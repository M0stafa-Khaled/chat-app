import { toast } from "sonner";

interface ErrRes {
  success: false;
  message: string;
  errors: {
    field: string;
    message: string;
  }[];
}

export const handleErrRes = (err: unknown) => {
  const errRes = err as ErrRes;
  console.log(err);
  if (errRes?.success === false) {
    if (
      errRes?.errors &&
      Array.isArray(errRes.errors) &&
      errRes.errors.length > 0
    ) {
      errRes.errors.forEach((e) => toast.error(`${e.field}: ${e.message}`));
    } else {
      toast.error(errRes.message || "An error occurred");
    }
  }
};
