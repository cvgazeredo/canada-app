"use client";

import { useEffect, useState } from "react";

import ProfileTitleEditor from "@/components/profile-title-editor";
import RequestDetailedAnalysisButton from "@/components/request-detailed-analysis-button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SavedProfileSummary } from "@/lib/data/store";

type SavedProfilesTableProps = {
  profiles: SavedProfileSummary[];
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString();
}

function formatTier(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export default function SavedProfilesTable({ profiles }: SavedProfilesTableProps) {
  const [profileRows, setProfileRows] = useState(profiles);

  useEffect(() => {
    setProfileRows(profiles);
  }, [profiles]);

  return (
    <div className="overflow-x-auto rounded-xl border border-zinc-200">
      <Table className="min-w-[760px]">
        <TableHeader className="bg-zinc-50">
          <TableRow>
            <TableHead className="px-4 py-3">Label</TableHead>
            <TableHead className="px-4 py-3">Snapshot</TableHead>
            <TableHead className="px-4 py-3">Competitiveness</TableHead>
            <TableHead className="px-4 py-3">Last Updated</TableHead>
            <TableHead className="px-4 py-3">Likelihood Analysis</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-zinc-200">
          {profileRows.map((profile) => (
            <TableRow key={profile.id} className="bg-white">
              <TableCell className="px-4 py-3 text-zinc-800">
                <ProfileTitleEditor
                  profile={profile}
                  variant="list"
                  href={`/saved-profiles/${profile.id}`}
                  onUpdated={(updatedProfile) => {
                    setProfileRows((currentRows) =>
                      currentRows.map((currentProfile) =>
                        currentProfile.id === updatedProfile.id ? updatedProfile : currentProfile,
                      ),
                    );
                  }}
                />
              </TableCell>
              <TableCell className="px-4 py-3 font-semibold text-zinc-900">
                {profile.assessmentMode === "basic" ? "Basic first assessment" : profile.total}
              </TableCell>
              <TableCell className="px-4 py-3 text-zinc-800">
                {formatTier(profile.competitivenessTier)}
              </TableCell>
              <TableCell className="px-4 py-3 text-zinc-600">{formatDate(profile.updatedAt)}</TableCell>
              <TableCell className="px-4 py-3">
                <RequestDetailedAnalysisButton
                  profileId={profile.id}
                  variant="inline"
                  assessmentMode={profile.assessmentMode}
                  detailedAnalysisPaymentStatus={profile.detailedAnalysisPaymentStatus}
                  detailedAnalysisPaymentConfirmedAt={profile.detailedAnalysisPaymentConfirmedAt}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
