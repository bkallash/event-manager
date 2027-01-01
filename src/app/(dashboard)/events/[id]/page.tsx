import {
  Alert,
  Badge,
  Card,
  Grid,
  GridCol,
  Group,
  Progress,
  Skeleton,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import {
  IconCalendar,
  IconCircleCheck,
  IconClock,
  IconInfoCircle,
  IconMapPin,
  IconUser,
} from "@tabler/icons-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackToEvents } from "@/components/BackToEvents";
import { WeatherBadge } from "@/components/WeatherBadge";
import { eventService } from "@/core/container";
import type { EventDetails } from "@/core/interfaces/IEventRepo";
import { formatGazaRange } from "@/lib/gazaTime";
import { requireSession } from "@/lib/session";
import { CancelButton } from "./CancelButton";
import { RegisterButton } from "./RegisterButton";

export const metadata: Metadata = { title: "Event details" };

const statusColors = { DRAFT: "gray", PUBLISHED: "teal", CANCELLED: "red" };

async function Weather({ event }: { event: EventDetails }) {
  return <WeatherBadge forecast={await eventService.forecast(event)} />;
}

type DetailProps = { icon: typeof IconUser; label: string; children: React.ReactNode };

function Detail({ icon: Icon, label, children }: DetailProps) {
  return (
    <Group gap="sm" wrap="nowrap" align="flex-start">
      <Icon size={20} style={{ flexShrink: 0 }} aria-hidden />
      <div>
        <Text size="xs" c="dimmed">
          {label}
        </Text>
        <Text size="sm" component="div">
          {children}
        </Text>
      </div>
    </Group>
  );
}

function OwnStatus({ registration }: { registration: EventDetails["registration"] }) {
  if (!registration || registration.status === "CANCELLED") return null;
  const confirmed = registration.status === "CONFIRMED";
  const Icon = confirmed ? IconCircleCheck : IconClock;
  return (
    <Alert color={confirmed ? "teal" : "orange"} icon={<Icon aria-hidden />} title="Your registration">
      {confirmed ? "Confirmed" : `Waitlisted, position ${registration.position}`}
    </Alert>
  );
}

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireSession();
  const event = await eventService.details((await params).id, actor);
  if (!event) notFound();

  const { venue, capacity, confirmed, waiting, registration, closedReason, canCancel } = event;
  const registered = registration !== null && registration.status !== "CANCELLED";
  const full = confirmed >= capacity || waiting > 0;

  return (
    <Stack>
      <BackToEvents />
      <Grid>
        <GridCol span={{ base: 12, md: 8 }}>
          <Card>
            <Stack>
              <Group gap="xs">
                <Badge variant="light">{event.category}</Badge>
                <Badge variant="light" color={statusColors[event.status]}>
                  {event.status}
                </Badge>
              </Group>
              <Title order={2} style={{ overflowWrap: "anywhere" }}>
                {event.title}
              </Title>
              <Suspense fallback={<Skeleton h={28} maw={320} />}>
                <Weather event={event} />
              </Suspense>
              <Text style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{event.description}</Text>
              <Detail icon={IconCalendar} label="Date and time (Gaza)">
                {formatGazaRange(event.startAt, event.endAt)}
              </Detail>
              <Detail icon={IconMapPin} label="Venue">
                {venue.name}, {venue.location}
                <Text size="xs" c="dimmed">
                  Coordinates: {venue.lat}, {venue.lng}
                </Text>
              </Detail>
              <Detail icon={IconUser} label="Organizer">
                {event.organizerName}
              </Detail>
            </Stack>
          </Card>
        </GridCol>
        <GridCol span={{ base: 12, md: 4 }}>
          <Card>
            <Stack>
              <Title order={3} size="h4">
                Registration
              </Title>
              <Stack gap={6}>
                <Text size="sm" fw={600}>
                  {confirmed} of {capacity} seats taken
                </Text>
                <Progress value={(confirmed / capacity) * 100} color="orange" size="lg" aria-label="Seats taken" />
                <Text size="sm" c="dimmed">
                  Waitlist: {waiting}
                </Text>
              </Stack>
              <OwnStatus registration={registration} />
              {closedReason && (
                <Alert color="gray" icon={<IconInfoCircle aria-hidden />}>
                  Registration is closed. {closedReason}.
                </Alert>
              )}
              {!closedReason && !registered && (
                <>
                  {full && <Text size="sm">No free seat right now. You can join the waitlist.</Text>}
                  <RegisterButton eventId={event.id} label={full ? "Join the waitlist" : "Register"} />
                </>
              )}
              {canCancel && registration && (
                <CancelButton
                  registrationId={registration.id}
                  freesSeat={!closedReason && registration.status === "CONFIRMED"}
                />
              )}
            </Stack>
          </Card>
        </GridCol>
      </Grid>
    </Stack>
  );
}
