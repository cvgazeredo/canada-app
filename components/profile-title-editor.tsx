"use client";

import Link from "next/link";
import { Eye, Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SavedProfileSummary } from "@/lib/data/store";
import { getSavedProfileDisplayLabel } from "@/lib/profiles/assessment-mode";
import { PROFILE_LABEL_MAX_LENGTH, normalizeProfileLabelInput } from "@/lib/profiles/title";

type UpdateProfileResponse =
  | {
      ok: true;
      profile: SavedProfileSummary;
    }
  | {
      ok: false;
      error?: string;
    };

type ProfileTitleEditorProps = {
  profile: SavedProfileSummary;
  variant: "list" | "detail";
  href?: string;
  onUpdated?: (profile: SavedProfileSummary) => void;
};

export default function ProfileTitleEditor({
  profile,
  variant,
  href,
  onUpdated,
}: ProfileTitleEditorProps) {
  const [currentProfile, setCurrentProfile] = useState(profile);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [isSavingTitle, setIsSavingTitle] = useState(false);
  const [titleError, setTitleError] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  const displayedTitle = getSavedProfileDisplayLabel({
    label: currentProfile.label,
    assessmentMode: currentProfile.assessmentMode,
    createdAt: currentProfile.createdAt,
  });

  useEffect(() => {
    setCurrentProfile(profile);
  }, [profile]);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isModalOpen]);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key !== "Escape" || isSavingTitle) {
        return;
      }

      setIsModalOpen(false);
      setTitleDraft("");
      setTitleError("");
    }

    window.addEventListener("keydown", handleEscapeKey);
    return () => {
      window.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isModalOpen, isSavingTitle]);

  function openTitleModal() {
    setTitleDraft(displayedTitle);
    setTitleError("");
    setIsModalOpen(true);
  }

  function closeTitleModal() {
    if (isSavingTitle) {
      return;
    }

    setIsModalOpen(false);
    setTitleDraft("");
    setTitleError("");
  }

  async function saveProfileTitle() {
    const normalizedTitle = normalizeProfileLabelInput(titleDraft);
    if (normalizedTitle.length === 0) {
      setTitleError("Enter a profile title.");
      return;
    }

    setIsSavingTitle(true);
    setTitleError("");

    try {
      const response = await fetch(`/api/profiles/${encodeURIComponent(currentProfile.id)}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          label: normalizedTitle,
        }),
      });

      const data = (await response.json()) as UpdateProfileResponse;
      if (!response.ok || !data.ok) {
        setTitleError(
          "error" in data && typeof data.error === "string"
            ? data.error
            : "Unable to update this profile title right now.",
        );
        return;
      }

      setCurrentProfile(data.profile);
      onUpdated?.(data.profile);
      setIsModalOpen(false);
      setTitleDraft("");
    } catch {
      setTitleError("Network error. Please try again.");
    } finally {
      setIsSavingTitle(false);
    }
  }

  return (
    <>
      {variant === "list" ? (
        <div className="flex min-w-0 items-center gap-1.5">
          <Link
            href={href ?? `/saved-profiles/${currentProfile.id}`}
            className="truncate font-medium text-zinc-800 underline-offset-2 hover:underline"
          >
            {displayedTitle}
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 cursor-pointer text-zinc-500 hover:text-zinc-900"
            onClick={openTitleModal}
            aria-label="Edit profile title"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            asChild
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 cursor-pointer text-zinc-500 hover:text-zinc-900"
          >
            <Link
              href={href ?? `/saved-profiles/${currentProfile.id}`}
              aria-label="View profile"
            >
              <Eye className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      ) : (
        <div className="mt-2 flex min-w-0 items-center gap-1.5">
          <h1 className="min-w-0 truncate text-2xl font-semibold text-zinc-900">{displayedTitle}</h1>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8 shrink-0 cursor-pointer text-zinc-500 hover:text-zinc-900"
            onClick={openTitleModal}
            aria-label="Edit profile title"
          >
            <Pencil className="h-4 w-4" />
          </Button>
        </div>
      )}

      {isModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/35 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`profile-title-modal-heading-${currentProfile.id}`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeTitleModal();
            }
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-xl"
            onMouseDown={(event) => {
              event.stopPropagation();
            }}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p
                  id={`profile-title-modal-heading-${currentProfile.id}`}
                  className="text-base font-semibold text-zinc-900"
                >
                  Edit profile title
                </p>
                <p className="mt-1 text-sm text-zinc-500">
                  Choose a short title you will recognize later.
                </p>
              </div>
              <p className="text-xs text-zinc-500">
                {titleDraft.length}/{PROFILE_LABEL_MAX_LENGTH}
              </p>
            </div>

            <div className="mt-4 space-y-2">
              <Label htmlFor={`profile-title-input-${currentProfile.id}`} className="sr-only">
                Profile title
              </Label>
              <Input
                id={`profile-title-input-${currentProfile.id}`}
                ref={inputRef}
                value={titleDraft}
                onChange={(event) => {
                  setTitleDraft(event.target.value);
                  if (titleError) {
                    setTitleError("");
                  }
                }}
                onBlur={() => {
                  setTitleDraft((currentValue) => normalizeProfileLabelInput(currentValue));
                }}
                maxLength={PROFILE_LABEL_MAX_LENGTH}
              />
              <p className="text-xs text-zinc-500">
                Current title: <span className="font-medium text-zinc-700">{displayedTitle}</span>
              </p>
              {titleError ? <p className="text-sm text-red-700">{titleError}</p> : null}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <Button type="button" variant="outline" onClick={closeTitleModal} disabled={isSavingTitle}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  void saveProfileTitle();
                }}
                disabled={isSavingTitle}
              >
                {isSavingTitle ? "Saving..." : "Save title"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
