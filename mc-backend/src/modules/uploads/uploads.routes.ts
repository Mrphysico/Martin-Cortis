import { Router } from "express";
import { parseSchema } from "../../lib/validate";
import { requireAuth } from "../../middleware/auth";
import { requireAdmin } from "../../middleware/requireAdmin";
import {
  getCloudinarySignature,
  UploadImageSchema,
  uploadProductImage
} from "./uploads.service";

export const uploadsRouter = Router();

uploadsRouter.use(requireAuth, requireAdmin);

uploadsRouter.post("/signature", (_req, res) => {
  res.json(getCloudinarySignature());
});

uploadsRouter.post("/", async (req, res) => {
  const input = parseSchema(UploadImageSchema, req.body);
  const result = await uploadProductImage(input.dataUrl);
  res.status(201).json(result);
});
