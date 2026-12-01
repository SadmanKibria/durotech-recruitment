import { Button } from "@/components/ui/button";

export function PanelHead({
  title,
  sub,
  action,
}: {
  title: string;
  sub: string;
  action?: () => void;
}) {
  return (
    <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-0.5 text-sm text-slate-500">{sub}</p>
      </div>
      {action && (
        <Button
          variant="outline"
          size="sm"
          className="rounded-lg"
          onClick={action}
        >
          View all
        </Button>
      )}
    </div>
  );
}

export function ReportNumber({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <p className="text-xs uppercase text-slate-500">{label}</p>
      <b className="mt-1 block text-lg">{value}</b>
    </div>
  );
}
