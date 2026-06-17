export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  if (error && typeof error === "object") {
    const value = error as {
      detail?: unknown;
      message?: unknown;
      msg?: unknown;
    };

    if (typeof value.message === "string") {
      return value.message;
    }

    if (typeof value.msg === "string") {
      return value.msg;
    }

    if (typeof value.detail === "string") {
      return value.detail;
    }

    if (Array.isArray(value.detail)) {
      return value.detail
        .map((item) => {
          if (
            item &&
            typeof item === "object" &&
            "msg" in item &&
            typeof item.msg === "string"
          ) {
            return item.msg;
          }

          return JSON.stringify(item);
        })
        .join(", ");
    }

    try {
      return JSON.stringify(error);
    } catch {
      return "An unexpected error occurred.";
    }
  }

  return "An unexpected error occurred.";
}
