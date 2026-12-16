import type { ChatStats } from "@/lib/types";

const PERSON_COLORS = [
  "#ff7448",
  "#e4b65a",
  "#7fb2e5",
  "#b08cf0",
  "#67c59f",
  "#ef8fb4",
];

const DONUT_RADIUS = 44;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const MONTH_INITIALS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];
const DAY_MS = 24 * 60 * 60 * 1000;

function fmt(value: number): string {
  return value.toLocaleString("en-US");
}

function personColor(index: number): string {
  return PERSON_COLORS[index % PERSON_COLORS.length];
}

function PersonDot({ index }: { index: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-3 w-3 shrink-0 rounded-full ring-2 ring-black/10"
      style={{ backgroundColor: personColor(index) }}
    />
  );
}

function PersonName({ index, children }: { index: number; children: React.ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-[13.5px] font-medium">
      <PersonDot index={index} />
      <span className="truncate">{children}</span>
    </span>
  );
}

function formatDuration(seconds: number | null | undefined): { value: string; unit: string } {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) {
    return { value: "—", unit: "" };
  }
  if (seconds < 60) return { value: String(Math.max(1, Math.round(seconds))), unit: "sec" };
  if (seconds < 3600) return { value: String(Math.round(seconds / 60)), unit: "min" };
  const hours = seconds / 3600;
  if (hours >= 10) return { value: String(Math.round(hours)), unit: "hrs" };
  return { value: hours.toFixed(1), unit: "hr" };
}

function formatSilence(hours: number | null | undefined): { value: string; unit: string } {
  if (hours === null || hours === undefined || !Number.isFinite(hours)) {
    return { value: "—", unit: "" };
  }
  if (hours >= 24) {
    const days = Math.max(1, Math.round(hours / 24));
    return { value: String(days), unit: days === 1 ? "day" : "days" };
  }
  if (hours >= 1) {
    const whole = Math.round(hours);
    return { value: String(whole), unit: whole === 1 ? "hour" : "hours" };
  }
  const minutes = Math.max(1, Math.round(hours * 60));
  return { value: String(minutes), unit: "min" };
}

function formatDay(isoDay: string): string {
  const date = new Date(`${isoDay}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDay;
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function YearCalendar({
  year,
  dayCounts,
  maxDay,
}: {
  year: string;
  dayCounts: Record<string, number>;
  maxDay: number;
}) {
  const yearNumber = Number(year);
  const firstMs = Date.UTC(yearNumber, 0, 1);
  const totalDays = Math.round((Date.UTC(yearNumber + 1, 0, 1) - firstMs) / DAY_MS);
  const leading = (new Date(firstMs).getUTCDay() + 6) % 7;
  const cells: (string | null)[] = Array.from({ length: leading }, () => null);
  for (let day = 0; day < totalDays; day += 1) {
    cells.push(new Date(firstMs + day * DAY_MS).toISOString().slice(0, 10));
  }
  const columns = Math.ceil(cells.length / 7);
  const remainder = columns * 7 - cells.length;

  return (
    <div>
      <p className="font-mono text-[10px] tracking-[0.16em] text-cream-soft/70">{year}</p>
      <div className="mt-2 grid grid-cols-12 text-[9px] font-medium text-faint">
        {MONTH_INITIALS.map((month, index) => (
          <span key={`${month}-${index}`}>{month}</span>
        ))}
      </div>
      <div
        className="mt-1.5 grid gap-[1px] sm:gap-[3px]"
        style={{
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          gridTemplateRows: "repeat(7, auto)",
          gridAutoFlow: "column",
        }}
      >
        {cells.map((key, index) => {
          if (!key) return <span key={`blank-${index}`} className="aspect-square" />;
          const count = dayCounts[key] ?? 0;
          let color = "rgba(244, 238, 226, 0.09)";
          if (count > 0) {
            const level = count / maxDay;
            color =
              level > 0.6
                ? "#ff7448"
                : level > 0.3
                  ? "rgba(255, 116, 72, 0.78)"
                  : level > 0.1
                    ? "rgba(255, 116, 72, 0.55)"
                    : "rgba(255, 116, 72, 0.32)";
          }
          return (
            <span
              key={key}
              title={`${formatDay(key)}: ${fmt(count)} ${count === 1 ? "message" : "messages"}`}
              className="aspect-square rounded-[2px]"
              style={{ backgroundColor: color }}
            />
          );
        })}
        {Array.from({ length: remainder }, (_, index) => (
          <span key={`pad-${index}`} className="aspect-square" />
        ))}
      </div>
    </div>
  );
}

export function ChatStatsView({
  stats,
  names,
}: {
  stats: ChatStats;
  names?: Record<string, string>;
}) {
  const label = (name: string) => names?.[name] ?? name;
  const participants = stats.participants;
  const manyPeople = participants.length > 2;

  const dayCounts = stats.dayCounts ?? {};
  const years = [...new Set(Object.keys(dayCounts).map((day) => day.slice(0, 4)))].sort();
  const maxDay = Object.values(dayCounts).reduce((max, count) => Math.max(max, count), 0);
  const hasTiming = Boolean(stats.firstMessageAt) && Object.keys(dayCounts).length > 0;

  const hours = stats.hourCounts && stats.hourCounts.length === 24 ? stats.hourCounts : [];
  const hourTotal = hours.reduce((sum, count) => sum + count, 0);
  const maxHour = hours.reduce((max, count) => Math.max(max, count), 0);
  const peakHour = hours.length > 0 ? hours.indexOf(maxHour) : -1;
  const lateShare =
    hourTotal > 0 ? Math.round((((hours[22] ?? 0) + (hours[23] ?? 0)) / hourTotal) * 100) : 0;

  const totalStarts = stats.initiators.reduce((sum, entry) => sum + entry.count, 0);
  const startShare = new Map(
    stats.initiators.map((entry) => [
      entry.name,
      totalStarts > 0 ? Math.round((entry.count / totalStarts) * 100) : 0,
    ]),
  );
  const replyByName = new Map(
    stats.replies.map((entry) => [entry.name, entry.medianSeconds ?? entry.averageSeconds]),
  );

  let running = 0;
  const donutSegments = participants.map((person, index) => {
    const share = Math.min(100, Math.max(0, person.share));
    const length = (share / 100) * DONUT_CIRCUMFERENCE;
    const segment = {
      name: person.name,
      color: personColor(index),
      length,
      offset: -running,
    };
    running += length;
    return segment;
  });

  const wordsByName = new Map((stats.topWords ?? []).map((entry) => [entry.name, entry.words]));
  const emojisByName = new Map((stats.topEmojis ?? []).map((entry) => [entry.name, entry.emojis]));

  return (
    <div className="mt-8 space-y-4 sm:space-y-5">
      {hasTiming && years.length > 0 && (
        <section className="rounded-[26px] border border-line/70 bg-panel-2 p-4 text-cream sm:p-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2 className="font-serif text-[1.7rem] leading-none text-cream sm:text-[1.9rem]">
              Calendar
            </h2>
            <p className="text-[12px] text-faint">
              One square per day. The brighter, the more you talked.
            </p>
          </div>
          <div className="mt-5 space-y-5">
            {years.map((year) => (
              <YearCalendar
                key={year}
                year={year}
                dayCounts={dayCounts}
                maxDay={Math.max(1, maxDay)}
              />
            ))}
          </div>
        </section>
      )}

      <div className="pt-2 sm:pt-3">
        <h2 className="font-serif text-[2rem] leading-[1.05] text-cream sm:text-[2.35rem]">
          Who talks, who starts.
        </h2>

        <div className="mt-4 space-y-3.5 sm:space-y-4">
          <section className="rounded-[26px] bg-mint p-4 text-mint-ink sm:p-6">
            <h3 className="text-[15px] font-semibold sm:text-[17px]">Messages</h3>
            <div
              className={`mt-4 grid gap-4 ${
                manyPeople ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2"
              }`}
            >
              {participants.map((person, index) => (
                <div key={person.name} className="min-w-0">
                  <PersonName index={index}>{label(person.name)}</PersonName>
                  <p
                    className={`mt-1.5 font-serif leading-none tracking-[-0.01em] ${
                      manyPeople ? "text-[1.85rem] sm:text-[2.3rem]" : "text-[2.1rem] sm:text-[2.7rem]"
                    }`}
                  >
                    {fmt(person.messages)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[26px] bg-lilac p-4 text-lilac-ink sm:p-6">
            <h3 className="text-[15px] font-semibold sm:text-[17px]">Share of voice</h3>
            <div className="mt-4 flex flex-wrap items-center gap-4 sm:flex-nowrap sm:gap-6">
              <div className="h-[104px] w-[104px] shrink-0 sm:h-[132px] sm:w-[132px]">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="60"
                    cy="60"
                    r={DONUT_RADIUS}
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.14"
                    strokeWidth="17"
                  />
                  {donutSegments.map((segment) => (
                    <circle
                      key={segment.name}
                      cx="60"
                      cy="60"
                      r={DONUT_RADIUS}
                      fill="none"
                      stroke={segment.color}
                      strokeWidth="17"
                      strokeDasharray={`${segment.length} ${DONUT_CIRCUMFERENCE - segment.length}`}
                      strokeDashoffset={segment.offset}
                    />
                  ))}
                </svg>
              </div>
              <div className="min-w-0 flex-1 space-y-2.5">
                {participants.map((person, index) => (
                  <p key={person.name} className="flex items-center gap-2 leading-none">
                    <span className="font-serif text-[1.75rem] leading-none sm:text-[2.1rem]">
                      {Math.round(person.share)}%
                    </span>
                    <PersonDot index={index} />
                    <span className="min-w-0 truncate text-[13.5px] font-medium">
                      {label(person.name)}
                    </span>
                  </p>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-[26px] bg-blush p-4 text-blush-ink sm:p-6">
            <h3 className="text-[15px] font-semibold sm:text-[17px]">
              Who starts the conversation
            </h3>
            <p className="mt-1 text-[12px] opacity-65">
              A new start is a message after six quiet hours.
            </p>
            <div className="mt-4 space-y-3">
              {participants.map((person, index) => {
                const share = startShare.get(person.name) ?? 0;
                return (
                  <div key={person.name} className="flex items-center gap-2.5 sm:gap-3">
                    <span className="flex w-[38%] min-w-0 items-center gap-2 text-[13px] font-medium">
                      <PersonDot index={index} />
                      <span className="truncate">{label(person.name)}</span>
                    </span>
                    <span className="h-3.5 flex-1 overflow-hidden rounded-full bg-black/10">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: `${Math.max(share, 2)}%`,
                          backgroundColor: personColor(index),
                        }}
                      />
                    </span>
                    <span className="w-9 shrink-0 text-right text-[13.5px] font-semibold">
                      {share}%
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {hasTiming && (
            <section className="rounded-[26px] bg-sky p-4 text-sky-ink sm:p-6">
              <h3 className="text-[15px] font-semibold sm:text-[17px]">Median reply time</h3>
              <p className="mt-1 text-[12px] opacity-65">
                How long each person takes to answer the other.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-4">
                {participants.map((person, index) => {
                  const duration = formatDuration(replyByName.get(person.name));
                  return (
                    <div key={person.name} className="min-w-0">
                      <PersonName index={index}>{label(person.name)}</PersonName>
                      <p className="mt-1.5 flex items-baseline gap-1.5">
                        <span className="font-serif text-[2rem] leading-none sm:text-[2.4rem]">
                          {duration.value}
                        </span>
                        {duration.unit && (
                          <span className="text-[12.5px] opacity-65">{duration.unit}</span>
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {hasTiming && stats.busiestDay && (
            <section className="rounded-[26px] bg-peach p-4 text-peach-ink sm:p-6">
              <h3 className="text-[15px] font-semibold sm:text-[17px]">Record day</h3>
              <div className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="font-serif text-[2.3rem] leading-none sm:text-[3rem]">
                  {fmt(stats.busiestDay.count)}
                </span>
                <span className="text-[13.5px] opacity-75">
                  messages on {formatDay(stats.busiestDay.date)}
                </span>
              </div>
            </section>
          )}

          {hasTiming && (
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <section className="min-w-0 rounded-[26px] bg-mint p-4 text-mint-ink sm:p-6">
                <h3 className="text-[14px] font-semibold sm:text-[17px]">Streak</h3>
                <p className="mt-3 flex flex-wrap items-baseline gap-x-1.5">
                  <span className="font-serif text-[2rem] leading-none sm:text-[2.6rem]">
                    {stats.streakDays ?? "—"}
                  </span>
                  {stats.streakDays !== null && stats.streakDays !== undefined && (
                    <span className="text-[12.5px] opacity-65">
                      {stats.streakDays === 1 ? "day" : "days"}
                    </span>
                  )}
                </p>
                <p className="mt-2 text-[11.5px] leading-snug opacity-65">
                  Longest run of days with a message.
                </p>
              </section>
              <section className="min-w-0 rounded-[26px] bg-blush p-4 text-blush-ink sm:p-6">
                <h3 className="text-[14px] font-semibold sm:text-[17px]">Longest silence</h3>
                <p className="mt-3 flex flex-wrap items-baseline gap-x-1.5">
                  <span className="font-serif text-[2rem] leading-none sm:text-[2.6rem]">
                    {formatSilence(stats.longestGapHours).value}
                  </span>
                  {formatSilence(stats.longestGapHours).unit && (
                    <span className="text-[12.5px] opacity-65">
                      {formatSilence(stats.longestGapHours).unit}
                    </span>
                  )}
                </p>
                <p className="mt-2 text-[11.5px] leading-snug opacity-65">
                  Wait between two messages.
                </p>
              </section>
            </div>
          )}

          {hasTiming && hourTotal > 0 && (
            <section className="rounded-[26px] bg-butter p-4 text-butter-ink sm:p-6">
              <h3 className="text-[15px] font-semibold sm:text-[17px]">By hour</h3>
              <div
                className="mt-4 flex h-24 items-end gap-[3px] sm:h-28"
                role="img"
                aria-label={`Messages by hour. Peak at ${String(peakHour).padStart(2, "0")}:00.`}
              >
                {hours.map((count, hour) => {
                  const height =
                    count > 0 && maxHour > 0 ? Math.max(6, Math.round((count / maxHour) * 100)) : 3;
                  const isPeak = hour === peakHour;
                  const isLate = hour >= 22 || hour < 5;
                  return (
                    <span
                      key={hour}
                      className="flex-1 rounded-t-[3px]"
                      style={{
                        height: `${height}%`,
                        backgroundColor: isPeak
                          ? "#3b2e0c"
                          : isLate
                            ? "rgba(59, 46, 12, 0.72)"
                            : "rgba(59, 46, 12, 0.38)",
                      }}
                    />
                  );
                })}
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] font-medium opacity-55">
                <span>00</span>
                <span>06</span>
                <span>12</span>
                <span>18</span>
              </div>
              <p className="mt-3 text-[13px] opacity-75">
                {lateShare}% after 10pm · peak at {String(peakHour).padStart(2, "0")}:00
              </p>
            </section>
          )}
        </div>
      </div>

      <div className="pt-2 sm:pt-3">
        <h2 className="font-serif text-[2rem] leading-[1.05] text-cream sm:text-[2.35rem]">
          Your words.
        </h2>

        <div className="mt-4 space-y-3.5 sm:space-y-4">
          <section className="rounded-[26px] bg-mint p-4 text-mint-ink sm:p-6">
            <h3 className="text-[15px] font-semibold sm:text-[17px]">Most used words</h3>
            <div
              className={`mt-4 grid gap-x-4 gap-y-5 ${
                manyPeople ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2"
              }`}
            >
              {participants.map((person, index) => {
                const words = wordsByName.get(person.name) ?? [];
                return (
                  <div key={person.name} className="min-w-0">
                    <PersonName index={index}>{label(person.name)}</PersonName>
                    {words.length > 0 ? (
                      <ul className="mt-2 space-y-1">
                        {words.map((word) => (
                          <li
                            key={word}
                            className="break-words text-[15.5px] font-medium leading-snug"
                          >
                            {word}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-[13px] opacity-60">No clear favourites.</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-[26px] bg-butter p-4 text-butter-ink sm:p-6">
            <h3 className="text-[15px] font-semibold sm:text-[17px]">Most used emojis</h3>
            <div
              className={`mt-4 grid gap-x-4 gap-y-5 ${
                manyPeople ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2"
              }`}
            >
              {participants.map((person, index) => {
                const emojis = emojisByName.get(person.name) ?? [];
                return (
                  <div key={person.name} className="min-w-0">
                    <PersonName index={index}>{label(person.name)}</PersonName>
                    {emojis.length > 0 ? (
                      <ul className="mt-2 space-y-1">
                        {emojis.map((emoji, emojiIndex) => (
                          <li
                            key={`${emoji}-${emojiIndex}`}
                            className="text-[1.65rem] leading-tight"
                          >
                            {emoji}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-2 text-[13px] opacity-60">No emojis found.</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
