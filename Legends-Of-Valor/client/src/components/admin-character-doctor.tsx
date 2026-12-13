import { useEffect, useState } from "react";
import type { Account } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Bug, CheckCircle2, RefreshCw, Search, Stethoscope, Trash2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";

export interface DoctorIssue {
  id: string;
  severity: "error" | "warning";
  title: string;
  detail: string;
}

export interface DoctorReport {
  account: {
    id: string;
    username: string;
    role: string;
    rank: string;
    race: string | null;
    gender: string | null;
    gold: number;
    rubies: number;
    wins: number;
    losses: number;
    npcFloor: number;
    npcLevel: number;
    lastActive: string | null;
  };
  profile: { totalRows: number; tables: { table: string; rows: number }[] };
  inventory: { items: number; equippedSlots: number; artifactSlots: number; pets: number };
  issues: DoctorIssue[];
  scannedAt: string;
}

interface AdminCharacterDoctorProps {
  players: Account[];
  toast: (options: { title: string; description?: string; variant?: "default" | "destructive" }) => void;
  initialUsername?: string;
}

export function AdminCharacterDoctor({ players, toast, initialUsername }: AdminCharacterDoctorProps) {
  const [username, setUsername] = useState(initialUsername ?? "");
  const [report, setReport] = useState<DoctorReport | null>(null);
  const [scanning, setScanning] = useState(false);
  const [confirmUsername, setConfirmUsername] = useState("");
  const [resetting, setResetting] = useState(false);

  const scan = async (name: string) => {
    const player = players.find((p) => p.username.toLowerCase() === name.trim().toLowerCase());
    if (!player) {
      toast({ title: "Player not found", description: `No account named "${name.trim()}".`, variant: "destructive" });
      return;
    }
    setScanning(true);
    try {
      const res = await apiRequest("GET", `/api/admin/players/${player.id}/diagnose`);
      setReport(await res.json());
      setConfirmUsername("");
    } catch (error: any) {
      toast({ title: "Scan failed", description: error.message || "Could not scan this player.", variant: "destructive" });
    } finally {
      setScanning(false);
    }
  };

  // Opening the tab from a player card scans that player straight away.
  useEffect(() => {
    if (initialUsername) void scan(initialUsername);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reset = async () => {
    if (!report) return;
    if (confirmUsername.trim().toLowerCase() !== report.account.username.toLowerCase()) {
      toast({ title: "Confirmation does not match", description: "Type the player's username exactly.", variant: "destructive" });
      return;
    }
    setResetting(true);
    try {
      const res = await apiRequest("POST", `/api/admin/players/${report.account.id}/reset-character`, { confirmUsername });
      const result = await res.json();
      toast({
        title: "Character reset",
        description: `${result.username}: ${result.totalRowsCleared} row${result.totalRowsCleared === 1 ? "" : "s"} cleared across ${result.cleared.length} table${result.cleared.length === 1 ? "" : "s"}.`,
      });
      queryClient.invalidateQueries({ queryKey: ["/api/accounts"] });
      setConfirmUsername("");
      await scan(result.username);
    } catch (error: any) {
      toast({ title: "Reset failed", description: error.message || "Could not reset this character.", variant: "destructive" });
    } finally {
      setResetting(false);
    }
  };

  const errorCount = report?.issues.filter((issue) => issue.severity === "error").length ?? 0;
  const warningCount = report?.issues.filter((issue) => issue.severity === "warning").length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-lg font-semibold">Character Doctor</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Scans a player's entire profile for broken data — gear equipped but missing from the inventory, pets that no longer exist,
          unknown items, invalid stats and more — and can reset the character cleanly no matter how much data it holds.
        </p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Search className="w-4 h-4 text-primary" />
            Scan a character
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input
              list="character-doctor-players"
              placeholder="Player username..."
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && username.trim()) void scan(username);
              }}
              data-testid="input-doctor-username"
            />
            <datalist id="character-doctor-players">
              {players.map((p) => (
                <option key={p.id} value={p.username} />
              ))}
            </datalist>
            <Button
              onClick={() => void scan(username)}
              disabled={scanning || !username.trim()}
              data-testid="button-doctor-scan"
            >
              <Bug className="w-4 h-4 mr-2" />
              {scanning ? "Scanning..." : "Search for bugs"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {report && (
        <>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Stethoscope className="w-4 h-4 text-primary" />
                {report.account.username}
                <Badge variant="secondary" className="capitalize">{report.account.role}</Badge>
                <Badge variant="outline">{report.account.rank}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground">Race / Gender</div>
                  <div className="capitalize">{report.account.race ?? "—"} / {report.account.gender ?? "—"}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground">Tower</div>
                  <div className="font-mono">Floor {report.account.npcFloor} · Lv {report.account.npcLevel}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground">Gold / Rubies</div>
                  <div className="font-mono">{report.account.gold.toLocaleString()} / {report.account.rubies.toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-muted-foreground">Record</div>
                  <div className="font-mono text-green-500">{report.account.wins}W</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="outline">{report.inventory.items} inventory items</Badge>
                <Badge variant="outline">{report.inventory.equippedSlots} equipped slots</Badge>
                <Badge variant="outline">{report.inventory.artifactSlots} artifact sockets</Badge>
                <Badge variant="outline">{report.inventory.pets} pets</Badge>
                <Badge variant="outline">{report.profile.totalRows.toLocaleString()} profile rows</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className={errorCount > 0 ? "border-red-500/30" : "border-green-500/30"}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                {errorCount > 0 ? <AlertTriangle className="w-4 h-4 text-red-400" /> : <CheckCircle2 className="w-4 h-4 text-green-400" />}
                Bugs found
                {errorCount > 0 && <Badge className="bg-red-600">{errorCount} error{errorCount === 1 ? "" : "s"}</Badge>}
                {warningCount > 0 && <Badge className="bg-amber-600">{warningCount} warning{warningCount === 1 ? "" : "s"}</Badge>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {report.issues.length === 0 ? (
                <p className="text-sm text-green-400">No problems found in this profile.</p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {report.issues.map((issue) => (
                    <div key={issue.id} className="flex gap-2 rounded-md border border-border/60 p-2">
                      <Badge
                        className={`h-5 shrink-0 ${issue.severity === "error" ? "bg-red-600" : "bg-amber-600"}`}
                      >
                        {issue.severity === "error" ? "Error" : "Warn"}
                      </Badge>
                      <div className="min-w-0">
                        <div className="text-sm font-medium">{issue.title}</div>
                        <div className="text-xs text-muted-foreground break-words">{issue.detail}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Profile data</CardTitle>
            </CardHeader>
            <CardContent>
              {report.profile.tables.length === 0 ? (
                <p className="text-sm text-muted-foreground">No related rows found.</p>
              ) : (
                <div className="max-h-56 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground text-xs">
                        <th className="text-left py-1.5">Table</th>
                        <th className="text-right py-1.5">Rows</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.profile.tables.map((row) => (
                        <tr key={row.table} className="border-b border-border/40">
                          <td className="py-1 font-mono text-xs">{row.table}</td>
                          <td className="py-1 text-right font-mono">{row.rows.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-red-500/30">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm text-red-400">
                <Trash2 className="w-4 h-4" />
                Reset character
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Clears every row this character owns — inventory, gear, pets, quests, skills, progress, currencies — and restores the
                account to a fresh start. Username, password, role, race, gender, portrait and VIP time are kept, and guild membership
                is left untouched. This cannot be undone. Runs server-side in one transaction, so profile size does not matter.
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  placeholder={`Type "${report.account.username}" to confirm`}
                  value={confirmUsername}
                  onChange={(e) => setConfirmUsername(e.target.value)}
                  data-testid="input-doctor-confirm"
                />
                <Button
                  variant="destructive"
                  onClick={() => void reset()}
                  disabled={
                    resetting ||
                    confirmUsername.trim().toLowerCase() !== report.account.username.toLowerCase()
                  }
                  data-testid="button-doctor-reset"
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${resetting ? "animate-spin" : ""}`} />
                  {resetting ? "Resetting..." : "Reset character"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
