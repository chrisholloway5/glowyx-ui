import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { guideHref, guideList } from "../../apps/docs/src/content/guides.ts";
import { repo } from "../items/load.ts";

/**
 * Our answers for the OpenSSF Best Practices badge. bestpractices.dev fills what is still empty in the
 * maintainer's form from this file, and leaves out, without a word, whatever it doesn't know. So this
 * looks at what a person would no longer see.
 */
const text = readFileSync(join(repo, ".bestpractices.json"), "utf8");
const answers = JSON.parse(text) as Record<string, string>;

const words = (list: string) => list.trim().split(/\s+/);

/** Every question of the badge, from criteria/criteria.yml of github.com/coreinfrastructure/best-practices-badge. */
const passing = words(`
  description_good interact contribution contribution_requirements floss_license floss_license_osi
  license_location documentation_basics documentation_interface sites_https discussion english
  maintained repo_public repo_track repo_interim repo_distributed version_unique version_semver
  version_tags release_notes release_notes_vulns report_process report_tracker report_responses
  enhancement_responses report_archive vulnerability_report_process vulnerability_report_private
  vulnerability_report_response build build_common_tools build_floss_tools test test_invocation
  test_most test_continuous_integration test_policy tests_are_added tests_documented_added warnings
  warnings_fixed warnings_strict know_secure_design know_common_errors crypto_published crypto_call
  crypto_floss crypto_keylength crypto_working crypto_weaknesses crypto_pfs crypto_password_storage
  crypto_random delivery_mitm delivery_unsigned vulnerabilities_fixed_60_days
  vulnerabilities_critical_fixed no_leaked_credentials static_analysis
  static_analysis_common_vulnerabilities static_analysis_fixed static_analysis_often
  dynamic_analysis dynamic_analysis_unsafe dynamic_analysis_enable_assertions
  dynamic_analysis_fixed`);

/** Those that silver asks for besides. The site answers one more by itself: whether the badge is passing. */
const silver = words(`
  dco governance code_of_conduct roles_responsibilities access_continuity bus_factor
  documentation_roadmap documentation_architecture documentation_security documentation_quick_start
  documentation_current documentation_achievements accessibility_best_practices
  internationalization sites_password_security maintenance_or_update vulnerability_report_credit
  vulnerability_response_process coding_standards coding_standards_enforced
  build_standard_variables build_preserve_debug build_non_recursive build_repeatable
  installation_common installation_standard_variables installation_development_quick
  external_dependencies dependency_monitoring updateable_reused_components interfaces_current
  automated_integration_testing regression_tests_added50 test_statement_coverage80
  test_policy_mandated implement_secure_design crypto_algorithm_agility crypto_credential_agility
  crypto_used_network crypto_tls12 crypto_certificate_verification crypto_verification_private
  signed_releases version_tags_signed input_validation hardening assurance_case`);

const questions = [...passing, ...silver];
const status = (id: string) => answers[`${id}_status`];
const reason = (id: string) => answers[`${id}_justification`] ?? "";

const github = "https://github.com/chrisholloway5/glowyx-ui";
const site = "https://glowyx-ui.com";

/** The addresses in a text, without the full stop or comma behind one. */
const addresses = [...text.matchAll(/https:\/\/[^\s"]+/g)].map(([address]) =>
  address.replace(/[.,]$/, ""),
);

/** The file of this repository that an address leads to, and the section it names. */
function ownFile(address: string): { file: string; section?: string } | undefined {
  const [path = "", section] = address.split("#");
  const [, kind, rest = ""] =
    new RegExp(`^${github}/(blob/main|wiki|actions/workflows)/(.+)$`).exec(path) ?? [];
  if (kind === "blob/main") return { file: rest, section };
  if (kind === "wiki") return { file: `wiki/${rest}.md`, section };
  if (kind) return { file: `.github/workflows/${rest}`, section };
  const form = /\/issues\/new\?template=([\w-]+\.yml)$/.exec(path)?.[1];
  return form ? { file: `.github/ISSUE_TEMPLATE/${form}` } : undefined;
}

/** The headings of a Markdown file, the way GitHub turns them into anchors. */
const sections = (markdown: string) =>
  [...markdown.matchAll(/^#+ (.+)$/gm)].map(([, title = ""]) =>
    title
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s/g, "-"),
  );

describe("the answers for the OpenSSF Best Practices badge", () => {
  it("answer each question, and nothing that the site doesn't ask", () => {
    const fields = questions.flatMap((id) => [`${id}_status`, `${id}_justification`]);
    expect(questions.filter((id) => status(id) === undefined)).toEqual([]);
    expect(Object.keys(answers).filter((field) => !fields.includes(field))).toEqual([]);
  });

  it("leave to the maintainer what only the maintainer knows, and give a reason for the rest", () => {
    // The site skips a "?", and the maintainer answers there.
    const open = ["know_secure_design", "know_common_errors", "documentation_achievements"];
    expect(questions.filter((id) => status(id) === "?")).toEqual(open);
    const others = questions.filter((id) => !open.includes(id));
    expect(others.filter((id) => !/^(?:Met|Unmet|N\/A)$/.test(status(id) ?? ""))).toEqual([]);
    expect(others.filter((id) => reason(id).length < 20)).toEqual([]);
  });

  it("show where to see it for all that is met", () => {
    const met = questions.filter((id) => status(id) === "Met");
    expect(met.filter((id) => !reason(id).includes("https://"))).toEqual([]);
  });

  it("name files and sections of this repository that exist", () => {
    const files = addresses.flatMap((address) => ownFile(address) ?? []);
    expect(files.length).toBeGreaterThan(50);
    const gone = files.filter(({ file, section }) => {
      if (!existsSync(join(repo, file))) return true;
      return section && !sections(readFileSync(join(repo, file), "utf8")).includes(section);
    });
    expect(gone).toEqual([]);
  });

  it("name pages that the site has", () => {
    const pages = ["/", "/r/button.json", "/docs/components/", "/docs/hooks/"];
    const known = new Set([...pages, ...guideList.map(({ slug }) => guideHref(slug))]);
    const linked = addresses.filter((address) => address.startsWith(`${site}/`));
    expect(linked.length).toBeGreaterThan(0);
    expect(linked.filter((address) => !known.has(address.slice(site.length)))).toEqual([]);
  });

  it("say what the settings of the tools do", () => {
    const { overrides } = JSON.parse(readFileSync(join(repo, "biome.json"), "utf8")) as {
      overrides: {
        includes: string[];
        linter?: { rules: Record<string, Record<string, string>> };
      }[];
    };
    const withoutRule = overrides.filter(({ linter }) => linter);
    const rules = withoutRule.flatMap(({ linter }) => Object.values(linter?.rules ?? {}));
    expect(rules.flatMap((group) => Object.entries(group))).toEqual([
      ["useHeadingContent", "off"],
      ["noLabelWithoutControl", "off"],
      ["noHeadElement", "off"],
    ]);
    const places = withoutRule.flatMap(({ includes }) => includes);
    const testsOrDocs = /^(?:\*\*\/\*\.test\.tsx$|apps\/docs\/|scripts\/registry\/fixture\/)/;
    expect(places.filter((place) => !testsOrDocs.test(place))).toEqual([]);
    expect(reason("warnings_strict")).toContain(
      "leaves out three rules, each only in tests or in the code of the docs site",
    );

    const review = readFileSync(join(repo, ".github/workflows/dependency-review.yml"), "utf8");
    const severity = /fail-on-severity: (\w+)/.exec(review)?.[1];
    expect(reason("dependency_monitoring")).toContain(`of ${severity} severity or worse fails`);
  });

  it("fit what the site reads: at most 100 kB, and no text longer than 8,192 characters", () => {
    expect(Buffer.byteLength(text)).toBeLessThan(100_000);
    expect(Object.values(answers).filter((answer) => answer.length > 8192)).toEqual([]);
  });
});
