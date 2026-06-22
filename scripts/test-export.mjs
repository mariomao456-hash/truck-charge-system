/**
 * 自定义导出 API 冒烟测试（需 dev 服务运行在 localhost:3000）
 * 运行: node scripts/test-export.mjs
 */

async function login() {
  const response = await fetch("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ account: "finance@demo1", password: "finance123" }),
  });
  const cookie = (response.headers.getSetCookie?.() ?? [])
    .map((item) => item.split(";")[0])
    .join("; ");
  if (!cookie) {
    throw new Error("登录失败，无法获取 cookie");
  }
  return cookie;
}

async function test(name, fn) {
  try {
    await fn();
    console.log(`✓ ${name}`);
    return true;
  } catch (error) {
    console.error(`✗ ${name}`);
    console.error(`  ${error instanceof Error ? error.message : error}`);
    return false;
  }
}

const cookie = await login();
console.log("已登录财务账号\n");

const headers = {
  Cookie: cookie,
  "Content-Type": "application/json",
};

const today = new Date().toISOString().slice(0, 10);
const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  .toISOString()
  .slice(0, 10);

let passed = 0;
let total = 0;

async function run(name, fn) {
  total += 1;
  if (await test(name, fn)) {
    passed += 1;
  }
}

await run("快捷导出 GET period=month 返回 xlsx", async () => {
  const response = await fetch("http://localhost:3000/api/export?period=month", {
    headers: { Cookie: cookie },
  });
  if (!response.ok) {
    throw new Error(`status ${response.status}`);
  }
  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("spreadsheetml")) {
    throw new Error(`unexpected content-type: ${type}`);
  }
});

await run("自定义导出 POST 本月已通过", async () => {
  const response = await fetch("http://localhost:3000/api/export", {
    method: "POST",
    headers,
    body: JSON.stringify({
      startDate: monthStart,
      endDate: today,
      reviewStatus: "APPROVED",
    }),
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`status ${response.status}: ${text}`);
  }
  const count = response.headers.get("X-Export-Count");
  if (!count || Number(count) < 0) {
    throw new Error("missing X-Export-Count");
  }
});

await run("缺少日期应返回 400", async () => {
  const response = await fetch("http://localhost:3000/api/export", {
    method: "POST",
    headers,
    body: JSON.stringify({ endDate: today }),
  });
  if (response.status !== 400) {
    throw new Error(`expected 400, got ${response.status}`);
  }
});

await run("结束日期早于开始日期应返回 400", async () => {
  const response = await fetch("http://localhost:3000/api/export", {
    method: "POST",
    headers,
    body: JSON.stringify({
      startDate: today,
      endDate: "2020-01-01",
    }),
  });
  if (response.status !== 400) {
    throw new Error(`expected 400, got ${response.status}`);
  }
});

const driversRes = await fetch("http://localhost:3000/api/drivers", {
  headers: { Cookie: cookie },
});
const driversData = await driversRes.json();
const driverId = driversData.data?.[0]?.id;

const vehiclesRes = await fetch("http://localhost:3000/api/vehicles", {
  headers: { Cookie: cookie },
});
const vehiclesData = await vehiclesRes.json();
const vehicleId = vehiclesData.data?.[0]?.id;

if (driverId) {
  await run("按司机筛选导出", async () => {
    const response = await fetch("http://localhost:3000/api/export", {
      method: "POST",
      headers,
      body: JSON.stringify({
        startDate: monthStart,
        endDate: today,
        driverIds: [driverId],
        reviewStatus: "",
      }),
    });
    if (response.status === 404) {
      return;
    }
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
  });
}

if (vehicleId) {
  await run("按车辆筛选导出", async () => {
    const response = await fetch("http://localhost:3000/api/export", {
      method: "POST",
      headers,
      body: JSON.stringify({
        startDate: monthStart,
        endDate: today,
        vehicleIds: [vehicleId],
        reviewStatus: "APPROVED",
      }),
    });
    if (response.status === 404) {
      return;
    }
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
  });
}

console.log(`\n结果: ${passed}/${total} 通过`);
process.exit(passed === total ? 0 : 1);
