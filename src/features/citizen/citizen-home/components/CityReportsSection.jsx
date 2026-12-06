import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Heart, ImageOff, MapPin, VenetianMask } from "lucide-react";
import Avatar from "@/components/common/Avatar";
import { REPORT_PRIORITY } from "@/lib/constants";
import { categoryIcon } from "@/lib/categoryIcons";
import { cn } from "@/lib/utils";
import { assetUrl } from "@/lib/assetUrl";
import { useLanguage } from "@/app/providers/LanguageProvider";
import { useCityReports } from "../hooks/useCityReports";
import { useCommunitySupport } from "../hooks/useCommunitySupport";
import { escalatedPriority, reportScore } from "../supportEngine";

// Carousel limit: up to 5 spotlight reports can be swiped horizontally
// without expanding the vertical height of the citizen home screen.
const MAX_VISIBLE = 5;

const relativeTime = (iso) => {
  if (!iso) return "";
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
};

function ReportHeroMedia({ src, alt, category, color }) {
  const [broken, setBroken] = useState(false);
  const resolved = assetUrl(src);

  if (!resolved || broken) {
    const CatIcon = categoryIcon({ categoryName: category });
    return (
      <div
        className="relative flex h-44 w-full items-center justify-center overflow-hidden bg-gradient-to-br from-muted/70 via-muted to-muted/40"
        style={color ? { backgroundColor: `${color}12` } : undefined}
      >
        <div
          className="pointer-events-none absolute -bottom-5 -right-5 opacity-10"
          style={{ color: color || "currentColor" }}
          aria-hidden="true"
        >
          <CatIcon className="size-36" />
        </div>
        <div className="flex flex-col items-center gap-1.5 text-muted-foreground/60">
          <CatIcon className="size-8" style={{ color: color || undefined }} />
          <span className="text-xs font-medium">{category || "Report"}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-44 w-full overflow-hidden bg-muted">
      <img
        src={resolved}
        alt={alt || "Report image"}
        loading="lazy"
        onError={() => setBroken(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
}

function CardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm">
      <div className="h-44 w-full animate-pulse bg-muted" />
      <div className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="size-6 animate-pulse rounded-full bg-muted" />
            <div className="h-3 w-28 animate-pulse rounded bg-muted" />
          </div>
          <div className="h-4 w-20 animate-pulse rounded bg-muted" />
        </div>
        <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-3 w-full animate-pulse rounded bg-muted" />
      </div>
      <div className="flex items-center justify-between border-t border-border/60 bg-muted/20 p-3.5">
        <div className="h-7 w-24 animate-pulse rounded-lg bg-muted" />
        <div className="h-7 w-28 animate-pulse rounded-lg bg-muted" />
      </div>
    </div>
  );
}

export default function CityReportsSection() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { reports, isLoading, error } = useCityReports();
  const { isSupported, isPending, toggleSupport } = useCommunitySupport();
  const [countOverrides, setCountOverrides] = useState({});

  const scrollRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const visibleReports = reports.slice(0, MAX_VISIBLE);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const slideWidth = el.offsetWidth;
    if (slideWidth <= 0) return;
    const newIndex = Math.round(el.scrollLeft / slideWidth);
    if (newIndex >= 0 && newIndex < visibleReports.length) {
      setActiveIndex(newIndex);
    }
  }, [visibleReports.length]);

  const scrollToSlide = (index) => {
    const el = scrollRef.current;
    if (!el) return;
    const slideWidth = el.offsetWidth;
    el.scrollTo({
      left: index * slideWidth,
      behavior: "smooth",
    });
    setActiveIndex(index);
  };

  async function handleSupport(report) {
    const result = await toggleSupport(report.id);
    if (result.ok) {
      if (typeof result.supportCount === "number") {
        setCountOverrides((prev) => ({ ...prev, [report.id]: result.supportCount }));
      }
      if (result.removed) {
        toast(t("Support removed"));
      } else {
        toast.success(
          t("You earned +{points} points for supporting this report", { points: result.reward })
        );
      }
      return;
    }
    if (result.reason === "PENDING") return;
    if (result.reason === "LIMIT_REACHED") {
      toast.error(t("Daily limit reached: You can only support 5 reports per day"));
    } else if (result.reason === "ALREADY_SUPPORTED" || result.reason === "NOT_SUPPORTED") {
      // Local red state drifted from server; silent reconcile
    } else {
      toast.error(result.message ?? t("Could not update your support. Please try again."));
    }
  }

  if (isLoading) {
    return <CardSkeleton />;
  }

  if (error) {
    return <p className="py-4 text-sm text-destructive">{t("Failed to load the community feed")}</p>;
  }

  if (!visibleReports.length) {
    return (
      <p className="py-6 text-center text-sm text-muted-foreground">
        {t("No active issues reported right now")}
      </p>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Horizontal Snap Scroll Track */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex w-full snap-x snap-mandatory overflow-x-auto scrollbar-none"
      >
        {visibleReports.map((report) => {
          const supported = isSupported(report.id);
          const votes = countOverrides[report.id] ?? report.supportCount ?? 0;
          const priority = escalatedPriority(report, reportScore(report, votes));
          const priorityKey = (priority || report.priority || "NORMAL").toUpperCase();
          const priorityConfig = REPORT_PRIORITY[priorityKey] || REPORT_PRIORITY.NORMAL;
          const reporter = report.reporterName?.trim();
          const isAnon = report.anonymous || !reporter;
          const CatIcon = categoryIcon(report);

          return (
            <div
              key={report.id}
              className="w-full shrink-0 snap-center"
            >
              <div
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/map?focus=${report.id}`)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") navigate(`/map?focus=${report.id}`);
                }}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm transition-all duration-150 hover:border-border hover:shadow-md active:scale-[0.99]"
              >
                {/* 1. Hero Media Banner with Category Badge & Location Overlay */}
                <div className="relative">
                  <ReportHeroMedia
                    src={report.imageUrl}
                    alt={report.categoryName || ""}
                    category={report.categoryName}
                    color={report.categoryColor}
                  />

                  {/* Top Floating Category Badge with White/Light Background */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-3">
                    <span
                      className="flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold shadow-md backdrop-blur-md dark:bg-card/95"
                      style={{
                        borderColor: report.categoryColor ? `${report.categoryColor}55` : "rgba(0, 0, 0, 0.12)",
                        borderWidth: 1.5,
                      }}
                    >
                      <CatIcon className="size-3.5 shrink-0" style={{ color: report.categoryColor || undefined }} />
                      <span className="font-semibold text-slate-900 dark:text-foreground">{report.categoryName}</span>
                    </span>
                  </div>

                  {/* Bottom Location Overlay */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 pt-6">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-white drop-shadow-sm">
                      <MapPin className="size-3.5 shrink-0 text-primary-foreground" />
                      <span className="truncate">
                        {report.addressText || report.title || t("Yangon")}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 2. Content Body: Reporter, Time, Status Tag, Description */}
                <div className="flex flex-col gap-2.5 p-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    {/* Reporter & relative time */}
                    <div className="flex min-w-0 items-center gap-2">
                      {isAnon ? (
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                          <VenetianMask className="size-3" />
                        </span>
                      ) : (
                        <Avatar name={reporter} size="xs" />
                      )}
                      <span className="truncate font-medium text-foreground">
                        {isAnon ? t("Anonymous Citizen") : reporter}
                      </span>
                      <span className="text-[11px] text-muted-foreground">· {relativeTime(report.createdAt)}</span>
                    </div>

                    {/* Status/Priority Tag with related color */}
                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold border",
                        priorityConfig.bgClass,
                        priorityConfig.textClass,
                        "border-current/25"
                      )}
                    >
                      <span className="font-normal opacity-75">{t("Status")}-</span>
                      <span>{t(priorityConfig.label)}</span>
                    </span>
                  </div>

                  {report.description && (
                    <p className="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
                      {report.description}
                    </p>
                  )}
                </div>

                {/* 3. Action Footer: Support CTA + View Location CTA */}
                <div className="flex items-center justify-between gap-3 border-t border-border/60 bg-muted/20 px-4 py-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSupport(report);
                    }}
                    disabled={isPending(report.id)}
                    aria-pressed={supported}
                    title={supported ? t("Tap to remove your support") : undefined}
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-60",
                      supported
                        ? "border-rose-600 bg-rose-600 text-white shadow-sm hover:bg-rose-700 dark:border-rose-500 dark:bg-rose-500 dark:hover:bg-rose-600"
                        : "border-border text-rose-600 hover:bg-rose-500/10 dark:text-rose-400"
                    )}
                  >
                    <Heart className={cn("size-3.5", supported && "fill-current")} />
                    {supported ? t("Supported") : t("Support")}
                    <span
                      className={cn(
                        "tabular-nums",
                        supported ? "text-white/80" : "text-rose-600/70 dark:text-rose-400/70"
                      )}
                    >
                      {votes}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/map?focus=${report.id}`);
                    }}
                    className="flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20"
                  >
                    <MapPin className="size-3.5" />
                    {t("View Location")}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 4. Controls: Pagination Dots and Prev/Next Arrows */}
      {visibleReports.length > 1 && (
        <div className="mt-3 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => scrollToSlide(Math.max(0, activeIndex - 1))}
            disabled={activeIndex === 0}
            aria-label={t("Previous report")}
            className="flex size-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-all hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronLeft className="size-4" />
          </button>

          <div
            className="flex items-center gap-1.5"
            role="tablist"
            aria-label={t("Report slides")}
          >
            {visibleReports.map((r, idx) => (
              <button
                key={r.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={t("Go to report {index}", { index: idx + 1 })}
                onClick={() => scrollToSlide(idx)}
                className={cn(
                  "h-2 rounded-full transition-all duration-300",
                  idx === activeIndex
                    ? "w-6 bg-primary"
                    : "w-2 bg-muted-foreground/30 hover:bg-muted-foreground/60"
                )}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollToSlide(Math.min(visibleReports.length - 1, activeIndex + 1))}
            disabled={activeIndex === visibleReports.length - 1}
            aria-label={t("Next report")}
            className="flex size-7 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-all hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-30"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
}
