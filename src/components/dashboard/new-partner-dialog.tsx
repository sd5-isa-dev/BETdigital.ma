"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { HandshakeIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createPartnerAction } from "@/lib/actions/partners";

export function NewPartnerDialog({ workspaceId }: { workspaceId: string }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isPending, startTransition] = useTransition();

  function reset() {
    setName("");
    setCategory("");
    setContactName("");
    setEmail("");
    setPhone("");
  }

  function handleSubmit() {
    startTransition(async () => {
      const result = await createPartnerAction({ workspaceId, name, category, contactName, email, phone });
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Partenaire ajouté");
      reset();
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <PlusIcon className="size-4 mr-1.5" />
          Ajouter un partenaire
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <HandshakeIcon className="size-5 text-primary" />
            Nouveau partenaire
          </DialogTitle>
          <DialogDescription>Ajoutez un sous-traitant, fournisseur ou bureau d&apos;études.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="partner-name">Nom</Label>
            <Input id="partner-name" placeholder="Société Al Omrane" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="partner-category">Catégorie</Label>
            <Input
              id="partner-category"
              placeholder="Sous-traitant, Fournisseur, Bureau d'études..."
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="partner-contact">Contact</Label>
            <Input id="partner-contact" placeholder="Nom du contact" value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="partner-email">Email</Label>
              <Input id="partner-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="partner-phone">Téléphone</Label>
              <Input id="partner-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Annuler
          </Button>
          <Button onClick={handleSubmit} disabled={isPending || !name.trim()}>
            {isPending ? "Ajout..." : "Ajouter"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
