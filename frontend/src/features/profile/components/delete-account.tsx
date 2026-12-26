import { useState, type FormEvent } from "react";
import { FormField } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { FormError } from "@/features/auth/components/form-error";
import { useDeleteAccount } from "../hooks";
import { deleteText as t } from "../messages";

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
        <Button variant="outline" className="border-destructive text-destructive">{t.open}</Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{t.title}</DialogTitle>
            <DialogDescription>{t.body}</DialogDescription>
          </DialogHeader>
          <FormError error={remove.error} />
          <FormField label={t.password}>
            {(field) => (
              <PasswordInput {...field} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
            )}
          </FormField>
          <DialogFooter>
            <DialogClose asChild><Button variant="ghost">{t.keep}</Button></DialogClose>
            <Button type="submit" variant="destructive" disabled={!password || remove.isPending}>
              {remove.isPending ? t.deleting : t.confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
