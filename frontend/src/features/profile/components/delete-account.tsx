import { useState, type FormEvent } from "react";
import { FormField } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { FormError } from "@/features/auth/components/form-error";
import { useDeleteAccount } from "../hooks";

export function DeleteAccount() {
  const [password, setPassword] = useState("");
  const remove = useDeleteAccount();
  const reset = () => {
    setPassword("");
    remove.reset();
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    remove.mutate({ password });
  };
  return (
    <Dialog onOpenChange={reset}>
      <DialogTrigger asChild>
        <Button variant="outline" className="border-destructive text-destructive">Delete account</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>Your profile, workouts, meals and journal are erased for good. This can't be undone.</DialogDescription>
          </DialogHeader>
          <FormError error={remove.error} />
          <FormField label="Your password">
            {(field) => (
              <PasswordInput {...field} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
            )}
          </FormField>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">Keep my account</Button></DialogClose>
            <Button type="submit" variant="destructive" disabled={!password || remove.isPending}>
              {remove.isPending ? "Deleting…" : "Delete everything"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
