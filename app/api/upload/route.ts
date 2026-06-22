import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { jsonError, jsonOk } from "@/lib/api-utils";
import {
  allowedImageExtensions,
  allowedImageTypes,
} from "@/lib/charge-record-utils";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_FILES = 3;

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("上传数据格式不正确");
  }

  const files = formData
    .getAll("files")
    .filter((item): item is File => item instanceof File && item.size > 0);

  if (files.length === 0) {
    return jsonError("请选择要上传的图片");
  }
  if (files.length > MAX_FILES) {
    return jsonError(`最多上传 ${MAX_FILES} 张图片`);
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });

  const urls: string[] = [];

  for (const file of files) {
    if (!allowedImageTypes.has(file.type)) {
      return jsonError("仅支持 JPG、JPEG、PNG 格式图片");
    }

    const extension = path.extname(file.name).toLowerCase();
    if (!allowedImageExtensions.has(extension)) {
      return jsonError("仅支持 JPG、JPEG、PNG 格式图片");
    }

    if (file.size > MAX_FILE_SIZE) {
      return jsonError("单张图片不能超过 10MB");
    }

    const fileName = `${Date.now()}-${sanitizeFileName(file.name)}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(uploadDir, fileName), buffer);
    urls.push(`/uploads/${fileName}`);
  }

  return jsonOk({ urls });
}
