"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { APPLICATION_STATUSES, type Agent, type Candidate, type Employer, type PortalData, type PortalJob } from "@/lib/portal/types";

export type Modal =
  | { type: "candidate"; item?: Candidate }
  | { type: "job"; item?: PortalJob }
  | { type: "agent"; item?: Agent }
  | { type: "employer"; item?: Employer }
  | { type: "transaction"; direction: "incoming" | "outgoing" }
  | null;

export function RecordDialog({
  modal,
  close,
  data,
  refresh,
}: {
  modal: Modal;
  close: () => void;
  data: PortalData;
  refresh: () => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  if (!modal) return null;
  const title =
    modal.type === "candidate"
      ? modal.item
        ? "Edit candidate"
        : "Add candidate"
      : modal.type === "job"
        ? modal.item
          ? "Edit job listing"
          : "Add job listing"
        : modal.type === "agent"
          ? modal.item
            ? "Edit agent"
            : "Add agent"
          : modal.type === "employer"
            ? modal.item
              ? "Edit employer"
              : "Add employer"
            : modal.direction === "incoming"
              ? "Record candidate payment"
              : "Record placement expense";
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const values = Object.fromEntries(new FormData(e.currentTarget));
    const action =
      modal.type === "candidate"
        ? "save_candidate"
        : modal.type === "job"
          ? "save_job"
          : modal.type === "agent"
            ? "save_agent"
            : modal.type === "employer"
              ? "save_employer"
              : "add_transaction";
    const response = await fetch("/api/portal/data", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action,
        ...("item" in modal && modal.item ? { id: modal.item.id } : {}),
        ...(modal.type === "transaction" ? { direction: modal.direction } : {}),
        ...values,
      }),
    });
    const result = (await response.json()) as { error?: string };
    setSaving(false);
    if (!response.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Saved successfully");
    close();
    await refresh();
  };
  return (
    <Dialog open onOpenChange={(open) => !open && close()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {modal.type === "job"
              ? "This listing can be published immediately or saved as paused."
              : "All financial amounts are in pounds sterling."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {modal.type === "candidate" && (
            <CandidateFields item={modal.item} data={data} />
          )}{" "}
          {modal.type === "job" && <JobFields item={modal.item} />}{" "}
          {modal.type === "agent" && <AgentFields item={modal.item} />}{" "}
          {modal.type === "employer" && <EmployerFields item={modal.item} />}{" "}
          {modal.type === "transaction" && (
            <TransactionFields data={data} direction={modal.direction} />
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={close}>
              Cancel
            </Button>
            <Button disabled={saving} className="bg-[#0d1974]">
              {saving ? "Saving…" : "Save record"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
function Field({
  label,
  name,
  defaultValue,
  type = "text",
  required = false,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        placeholder={placeholder}
      />
    </div>
  );
}
function NativeSelect({
  label,
  name,
  defaultValue,
  children,
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={name}>{label}</Label>
      <select
        id={name}
        name={name}
        defaultValue={defaultValue}
        className="h-9 w-full rounded-md border bg-white px-3 text-sm"
      >
        {children}
      </select>
    </div>
  );
}
function CandidateFields({
  item,
  data,
}: {
  item?: Candidate;
  data: PortalData;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Full name" name="name" defaultValue={item?.name} required />
      <Field
        label="Email address"
        name="email"
        type="email"
        defaultValue={item?.email}
      />
      <Field label="Phone" name="phone" defaultValue={item?.phone} />
      <Field
        label="Passport number"
        name="passportNumber"
        defaultValue={item?.passportNumber}
      />
      <Field
        label="Nationality"
        name="nationality"
        defaultValue={item?.nationality}
        required
      />
      <Field
        label="Destination country"
        name="destinationCountry"
        defaultValue={item?.destinationCountry}
        required
      />
      <Field
        label="Job title"
        name="jobTitle"
        defaultValue={item?.jobTitle}
        required
      />
      <Field
        label="Agreed amount (£)"
        name="agreedAmount"
        type="number"
        defaultValue={item ? item.agreedAmount / 100 : undefined}
        required
      />
      <NativeSelect
        label="Status"
        name="status"
        defaultValue={item?.status ?? "Applied"}
      >
        {APPLICATION_STATUSES.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </NativeSelect>
      <Field
        label="Arrival date"
        name="arrivalDate"
        type="date"
        defaultValue={item?.arrivalDate ?? ""}
      />
      <NativeSelect
        label="Visa required"
        name="visaRequired"
        defaultValue={item?.visaRequired ?? 1}
      >
        <option value="1">Yes</option>
        <option value="0">No</option>
      </NativeSelect>
      <NativeSelect
        label="Accommodation required"
        name="accommodation"
        defaultValue={item?.accommodation ?? 0}
      >
        <option value="1">Yes</option>
        <option value="0">No</option>
      </NativeSelect>
      <NativeSelect
        label="Food required"
        name="food"
        defaultValue={item?.food ?? 0}
      >
        <option value="1">Yes</option>
        <option value="0">No</option>
      </NativeSelect>
      <NativeSelect
        label="Agent"
        name="agentId"
        defaultValue={item?.agentId ?? ""}
      >
        <option value="">No agent</option>
        {data.agents.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect
        label="Employer"
        name="employerId"
        defaultValue={item?.employerId ?? ""}
      >
        <option value="">No employer</option>
        {data.employers.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name}
          </option>
        ))}
      </NativeSelect>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          defaultValue={item?.notes}
          placeholder="Latest update or follow-up note"
        />
      </div>
    </div>
  );
}
function JobFields({ item }: { item?: PortalJob }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        label="Job title"
        name="title"
        defaultValue={item?.title}
        required
      />
      <Field
        label="Employer / company"
        name="companyName"
        defaultValue={item?.companyName}
      />
      <Field
        label="Location"
        name="location"
        defaultValue={item?.location}
        required
      />
      <Field
        label="Country"
        name="country"
        defaultValue={item?.country}
        required
      />
      <NativeSelect
        label="Region"
        name="region"
        defaultValue={item?.region ?? "europe"}
      >
        <option value="europe">Europe</option>
        <option value="middle_east">Middle East</option>
        <option value="asia">Asia</option>
      </NativeSelect>
      <NativeSelect
        label="Industry"
        name="industry"
        defaultValue={item?.industry ?? "construction"}
      >
        <option value="construction">Construction</option>
        <option value="food_production">Food production</option>
        <option value="health">Health</option>
        <option value="engineering">Engineering</option>
        <option value="warehousing">Warehousing</option>
        <option value="garments">Garments</option>
      </NativeSelect>
      <NativeSelect
        label="Employment type"
        name="employmentType"
        defaultValue={item?.employmentType ?? "full_time"}
      >
        <option value="full_time">Full-time</option>
        <option value="part_time">Part-time</option>
        <option value="contract">Contract</option>
        <option value="temporary">Temporary</option>
      </NativeSelect>
      <Field
        label="Positions available"
        name="positionsAvailable"
        type="number"
        defaultValue={item?.positionsAvailable ?? 1}
        required
      />
      <Field
        label="Salary range"
        name="salaryRange"
        defaultValue={item?.salaryRange}
      />
      <Field
        label="Currency"
        name="currency"
        defaultValue={item?.currency ?? "GBP"}
      />
      <NativeSelect
        label="Listing status"
        name="active"
        defaultValue={String(item?.active ?? true)}
      >
        <option value="true">Live</option>
        <option value="false">Paused</option>
      </NativeSelect>
      <div />
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={item?.description}
          rows={5}
          required
        />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="requirements">Requirements</Label>
        <Textarea
          id="requirements"
          name="requirements"
          defaultValue={item?.requirements}
          rows={4}
        />
      </div>
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="benefits">Benefits</Label>
        <Textarea
          id="benefits"
          name="benefits"
          defaultValue={item?.benefits}
          rows={3}
        />
      </div>
    </div>
  );
}
function AgentFields({ item }: { item?: Agent }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        label="Agency name"
        name="name"
        defaultValue={item?.name}
        required
      />
      <Field
        label="Country"
        name="country"
        defaultValue={item?.country}
        required
      />
      <Field
        label="Contact person"
        name="contactName"
        defaultValue={item?.contactName}
      />
      <Field
        label="Email address"
        name="email"
        type="email"
        defaultValue={item?.email}
      />
      <Field label="Phone" name="phone" defaultValue={item?.phone} />
      <Field
        label="Commission percentage"
        name="commissionPct"
        type="number"
        defaultValue={item?.commissionPct}
        required
      />
    </div>
  );
}
function EmployerFields({ item }: { item?: Employer }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        label="Company name"
        name="name"
        defaultValue={item?.name}
        required
      />
      <Field
        label="Country"
        name="country"
        defaultValue={item?.country}
        required
      />
      <Field
        label="Contact person"
        name="contactName"
        defaultValue={item?.contactName}
      />
      <Field
        label="Email address"
        name="email"
        type="email"
        defaultValue={item?.email}
      />
      <Field label="Phone" name="phone" defaultValue={item?.phone} />
    </div>
  );
}
function TransactionFields({
  data,
  direction,
}: {
  data: PortalData;
  direction: "incoming" | "outgoing";
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <NativeSelect label="Candidate" name="candidateId">
        <option value="">Select candidate</option>
        {data.candidates.map((c) => (
          <option key={c.id} value={c.id}>
            {c.reference} — {c.name}
          </option>
        ))}
      </NativeSelect>
      <Field label="Amount (£)" name="amount" type="number" required />
      <NativeSelect label="Category" name="category">
        {(direction === "incoming"
          ? [
              "Candidate payment",
              "Deposit",
              "Final instalment",
              "Refund received",
            ]
          : [
              "Visa fee",
              "Transportation",
              "Accommodation",
              "Medical",
              "Translation",
              "Other expense",
            ]
        ).map((x) => (
          <option key={x}>{x}</option>
        ))}
      </NativeSelect>
      <Field
        label="Date"
        name="paidAt"
        type="date"
        defaultValue={new Date().toISOString().slice(0, 10)}
        required
      />
      <div className="space-y-2 sm:col-span-2">
        <Label htmlFor="note">Note</Label>
        <Textarea
          id="note"
          name="note"
          placeholder="Payment method, receipt reference or expense detail"
        />
      </div>
    </div>
  );
}
