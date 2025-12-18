"use server";

import { del, put } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { zfd } from "zod-form-data";

import { authActionClient } from "@/lib/actions/clients/auth";
import { db } from "@feedback/db";
import { users } from "@feedback/db/schema";

const uploadAvatarSchema = zfd.formData({
  file: zfd.file().optional(),
});

export const uploadAvatar = authActionClient
  .metadata({ actionName: "uploadAvatar", entity: "user" })
  .inputSchema(uploadAvatarSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const { file } = parsedInput;

    try {
      if (file == null) {
        throw new Error("No file provided");
      }

      const extension = file.name.split(".").pop() || "jpg";
      const filename = `${user.id}.${extension}`;

      // upload avatar to blob
      const blob = await put(`avatars/${filename}`, file, {
        access: "public",
        contentType: file.type,
        allowOverwrite: true,
      });

      // attach blob url to db
      await db
        .update(users)
        .set({
          avatar: blob.url,
        })
        .where(eq(users.id, user.id));

      revalidatePath(`/user/${user.id}`);

      return {
        success: true,
        url: blob.url,
      };
    } catch (error) {
      console.error("Avatar upload error:", error);
      throw new Error(
        error instanceof Error ? error.message : "Failed to update avatar",
      );
    }
  });

export const removeAvatar = authActionClient
  .metadata({ actionName: "removeAvatar", entity: "user" })
  .action(async ({ ctx: { user } }) => {
    try {
      // remove avatar from blob
      if (user.avatar) {
        await del(user.avatar);
      }

      // remove url from db
      await db
        .update(users)
        .set({
          avatar: null,
        })
        .where(eq(users.id, user.id));

      revalidatePath(`/user/${user.id}`);

      return { success: true };
    } catch (error) {
      console.error("Avatar upload error:", error);
      throw new Error(
        error instanceof Error ? error.message : "Failed to update avatar",
      );
    }
  });
