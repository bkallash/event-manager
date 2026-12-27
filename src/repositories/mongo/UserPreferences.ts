import { model, Schema } from "mongoose";

const schema = new Schema(
  {
    userId: { type: String, required: true, unique: true },
    theme: { type: String, enum: ["light", "dark"], default: "light" },
    pageSize: { type: Number, enum: [10, 25, 50], default: 10 },
    emailAlerts: { type: Boolean, default: true },
  },
  { versionKey: false, timestamps: { createdAt: false, updatedAt: true } },
);

export const UserPreferences = model("UserPreferences", schema, "user_preferences", {
  overwriteModels: true,
});
