import { useEffect, useMemo, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router";
import { Camera, Loader2, Save, UserRound } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(40, "Name must be at most 40 characters"),
  bio: z
    .string()
    .trim()
    .max(160, "Bio must be at most 160 characters")
    .optional()
    .or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

const Profile = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, updateProfile } = useAuth();

  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name || "",
      bio: user?.bio || "",
    },
    mode: "onTouched",
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate("/login");
    }
  }, [isAuthenticated, isLoading, navigate]);

  useEffect(() => {
    form.reset({
      name: user?.name || "",
      bio: user?.bio || "",
    });
  }, [user?.name, user?.bio, form]);

  const avatarPreview = useMemo(() => {
    if (avatarFile) {
      return URL.createObjectURL(avatarFile);
    }

    return user?.avatar || "";
  }, [avatarFile, user?.avatar]);

  useEffect(() => {
    if (!avatarFile || !avatarPreview) return;

    return () => {
      URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarFile, avatarPreview]);

  const onSubmit = async (values: FormValues) => {
    await updateProfile({
      name: values.name,
      bio: values.bio?.trim() ? values.bio.trim() : undefined,
      avatarFile,
    });
    setAvatarFile(null);
  };

  if (isLoading) {
    return (
      <div className="bg-background flex min-h-screen items-center justify-center">
        <Loader2 className="text-muted-foreground h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-xl">
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>Profile Settings</CardTitle>
          <Button asChild variant="outline">
            <Link to="/">Back to Chats</Link>
          </Button>
        </CardHeader>

        <CardContent>
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <div className="flex flex-col items-center gap-3">
                <Avatar className="size-28">
                  {avatarPreview ? <AvatarImage src={avatarPreview} /> : null}
                  <AvatarFallback>
                    {user?.name?.charAt(0) || <UserRound className="h-5 w-5" />}
                  </AvatarFallback>
                </Avatar>

                <label className="hover:bg-muted inline-flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition">
                  <Camera className="h-4 w-4" />
                  Change avatar
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setAvatarFile(file);
                    }}
                  />
                </label>
              </div>

              <Controller
                name="name"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Name</FieldLabel>
                    <FieldContent>
                      <Input
                        id={field.name}
                        placeholder="Your name"
                        aria-invalid={fieldState.invalid}
                        className="h-11"
                        {...field}
                      />
                      {fieldState.invalid ? (
                        <FieldError errors={[fieldState.error]} />
                      ) : null}
                    </FieldContent>
                  </Field>
                )}
              />

              <Controller
                name="bio"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor={field.name}>Bio</FieldLabel>
                    <FieldContent>
                      <Textarea
                        id={field.name}
                        placeholder="Tell people a little about you"
                        aria-invalid={fieldState.invalid}
                        className="border-input focus-visible:border-ring focus-visible:ring-ring/50 min-h-28 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-3"
                        maxLength={160}
                        {...field}
                      />
                      <div className="text-muted-foreground text-xs">
                        {field.value?.length || 0}/160
                      </div>
                      {fieldState.invalid ? (
                        <FieldError errors={[fieldState.error]} />
                      ) : null}
                    </FieldContent>
                  </Field>
                )}
              />

              <Button
                type="submit"
                size="lg"
                disabled={
                  form.formState.isSubmitting || !form.formState.isValid
                }
              >
                {form.formState.isSubmitting ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save />
                    Save Changes
                  </>
                )}
              </Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Profile;
