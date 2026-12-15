import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EmptyState } from "@/components/empty-state";
import { RatingStars } from "@/components/rating-stars";
import { SectionHeader } from "@/components/section-header";
import { ToastProvider, useToast } from "@/components/ui/toast";

function ToastTester() {
  const { showToast } = useToast();
  return (
    <button
      type="button"
      onClick={() => showToast({ title: "Saved", description: "Ready to drive." })}
    >
      Trigger
    </button>
  );
}

describe("Design system reusable components", () => {
  it("renders RatingStars with accessible label and review count", () => {
    render(<RatingStars rating={4.5} reviewCount={12} label="Bhera hub" />);
    expect(screen.getByLabelText("Bhera hub: Rated 4.5 out of 5")).toBeInTheDocument();
    expect(screen.getByText("4.5")).toBeInTheDocument();
    expect(screen.getByText("(12)")).toBeInTheDocument();
  });

  it("renders SectionHeader with optional eyebrow and description", () => {
    render(
      <SectionHeader
        eyebrow="Northern routes"
        title="Popular stops"
        description="Stops tested by EV owners."
      />,
    );
    expect(screen.getByText("Northern routes")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Popular stops" })).toBeInTheDocument();
    expect(screen.getByText("Stops tested by EV owners.")).toBeInTheDocument();
  });

  it("renders EmptyState and handles action click", () => {
    const onAction = vi.fn();
    render(
      <EmptyState
        title="No stops"
        message="Try another city."
        actionLabel="Reset"
        onAction={onAction}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("shows toast notifications via ToastProvider", () => {
    render(
      <ToastProvider>
        <ToastTester />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Trigger" }));
    expect(screen.getByText("Saved")).toBeInTheDocument();
    expect(screen.getByText("Ready to drive.")).toBeInTheDocument();
  });
});
