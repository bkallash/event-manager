import { Alert, Group, Text } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import type { BudgetResult } from "@/lib/schemas/budget";

function Row({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <Group justify="space-between" wrap="nowrap" c={color}>
      <Text>{label}</Text>
      <Text fw={700} ta="right">
        {value}
      </Text>
    </Group>
  );
}

export function BudgetResults({ estimate }: { estimate?: { result: BudgetResult; capacity?: number } }) {
  if (!estimate) return <Text c="dimmed">Enter the event details, then select Calculate.</Text>;

  const { result, capacity } = estimate;
  const { breakEvenCount, projectedProfit } = result;
  const loss = projectedProfit.startsWith("-");
  const warning =
    breakEvenCount === null
      ? "Cannot break even at this price"
      : capacity !== undefined &&
        breakEvenCount > capacity && `Break-even needs ${breakEvenCount} attendees, but the venue holds ${capacity}`;

  return (
    <>
      <Row label="Venue cost" value={`$${result.venueCost}`} />
      <Row label="Catering cost" value={`$${result.cateringCost}`} />
      <Row label="Total cost" value={`$${result.totalCost}`} />
      <Row label="Recommended price" value={`$${result.recommendedPrice}`} />
      <Row label="Ticket price" value={`$${result.ticketPrice}`} />
      <Row label="Break-even attendees" value={breakEvenCount === null ? "None" : String(breakEvenCount)} />
      <Row
        label={loss ? "Projected loss" : "Projected profit"}
        value={`$${projectedProfit.replace("-", "")}`}
        color={loss ? "red.8" : undefined}
      />
      {warning && (
        <Alert color="orange" icon={<IconAlertTriangle aria-hidden />} title="Warning" role="none">
          {warning}
        </Alert>
      )}
    </>
  );
}
