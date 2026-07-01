export const writerSchema = {
  type: "object",
  additionalProperties: false,
  required: ["text"],
  properties: {
    text: { type: "string" },
    comments: { type: "string" },
  },
};

export const editorSchema = {
  type: "object",
  additionalProperties: false,
  required: ["status", "issues"],
  properties: {
    status: { type: "string", enum: ["pass", "revise"] },
    comments: { type: "string" },
    issues: {
      type: "array",
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["type", "target", "note"],
        properties: {
          type: { type: "string" },
          target: { type: "string" },
          note: { type: "string" },
          suggestion: { type: "string" },
        },
      },
    },
  },
};

export const showrunnerSchema = {
  type: "object",
  additionalProperties: false,
  required: ["next"],
  properties: {
    next: { type: "string", enum: ["writer", "editor", "world", "accept_eligible"] },
    instruction: { type: "string" },
    comments: { type: "string" },
    spark_check: {
      type: "object",
      additionalProperties: false,
      properties: {
        spark_status: { type: "string", enum: ["ok", "needed"] },
        spark_pressure: { type: "string" },
      },
    },
  },
};

/** @param {string} role */
export function schemaForRole(role) {
  switch (role) {
    case "writer":
      return writerSchema;
    case "editor":
      return editorSchema;
    case "showrunner":
      return showrunnerSchema;
    default:
      throw new Error(`No schema for role: ${role}`);
  }
}
