"use client";

import { useState } from "react";
import styles from "@/app/onboarding/onboarding.module.css";
import { useOnboardingStepSync } from "@/contexts/OnboardingWizardContext";
import { GEOGRAPHIES, SECTORS, STAGES } from "@/lib/taxonomy";

type Props = {
  onBack: () => void;
  onNext: () => void;
};

export default function InvestorStep3({ onBack, onNext }: Props) {
  // Opțiunile vin din taxonomia comună; serverul salvează codurile.
  const [sectors, setSectors] = useState<string[]>(
    ["ai", "cleantech", "fintech"].map(SECTORS.tag),
  );
  const [otherSector, setOtherSector] = useState("");

  const [stages, setStages] = useState<string[]>(
    ["pre-seed", "seed", "series-a"].map(STAGES.label) as string[],
  );
  const [otherStage, setOtherStage] = useState("");

  const [geographies, setGeographies] = useState<string[]>(
    ["north-america", "global"].map(GEOGRAPHIES.tag),
  );
  const [otherGeo, setOtherGeo] = useState("");

  const sectorOptions = SECTORS.tags;

  const stageOptions = ["pre-seed", "seed", "series-a", "series-b", "series-c-plus", "growth"].map(
    STAGES.label,
  ) as string[];

  const geographyOptions = GEOGRAPHIES.tags;

  const toggleMulti = (
    value: string,
    setState: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setState((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value]
    );
  };

  useOnboardingStepSync(
    "investor",
    3,
    () => ({
      sectors,
      otherSector,
      stages,
      otherStage,
      geographies,
      otherGeo,
    }),
    [sectors, otherSector, stages, otherStage, geographies, otherGeo]
  );

  return (
    <div className={[styles.stepForm, styles.active].join(" ")}>
      <div className={styles.stepHeader}>
        <div className={styles.stepTag}>Investment Focus</div>
        <div className={styles.stepTitle}>What sectors interest you?</div>
        <div className={styles.stepSub}>
          Select all that apply. Our AI uses this to curate your deal flow and
          match you with relevant startups.
        </div>
      </div>

      <div className={styles.chipGroup} style={{ marginBottom: 20 }}>
        {sectorOptions.map((option) => (
          <div
            key={option}
            className={[
              styles.chip,
              sectors.includes(option) ? styles.selected : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => toggleMulti(option, setSectors)}
            role="button"
            tabIndex={0}
          >
            {option}
          </div>
        ))}

        <div
          className={[
            styles.chip,
            sectors.includes("other") ? styles.selected : "",
          ]
            .filter(Boolean)
            .join(" ")}
          onClick={() => toggleMulti("other", setSectors)}
          role="button"
          tabIndex={0}
        >
          ✏️ Other sector
        </div>

        {sectors.includes("other") && (
          <div
            className={styles.otherInputWrap}
            style={{ display: "block" }}
          >
            <input
              className={styles.otherInput}
              placeholder="e.g. Space Tech, Defense, Bioprinting…"
              type="text"
              value={otherSector}
              onChange={(e) => setOtherSector(e.target.value)}
            />
          </div>
        )}
      </div>

      <div className={styles.formGroup}>
        <label className={styles.formLabel}>Preferred Investment Stage</label>

        <div className={styles.chipGroup}>
          {stageOptions.map((option) => (
            <div
              key={option}
              className={[
                styles.chip,
                stages.includes(option) ? styles.selected : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => toggleMulti(option, setStages)}
              role="button"
              tabIndex={0}
            >
              {option}
            </div>
          ))}

          {/* <div
            className={[
              styles.chip,
              stages.includes("other") ? styles.selected : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => toggleMulti("other", setStages)}
            role="button"
            tabIndex={0}
          >
            ✏️ Other
          </div> */}

          {/* {stages.includes("other") && (
            <div
              className={styles.otherInputWrap}
              style={{ display: "block" }}
            >
              <input
                className={styles.otherInput}
                placeholder="e.g. Pre-IPO, SPAC, Buyout…"
                type="text"
                value={otherStage}
                onChange={(e) => setOtherStage(e.target.value)}
              />
            </div>
          )} */}
        </div>
      </div>

      <div className={styles.formGroup}>
        <label className={styles.formLabel}>Preferred Geography</label>

        <div className={styles.chipGroup}>
          {geographyOptions.map((option) => (
            <div
              key={option}
              className={[
                styles.chip,
                geographies.includes(option) ? styles.selected : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => toggleMulti(option, setGeographies)}
              role="button"
              tabIndex={0}
            >
              {option}
            </div>
          ))}

          {/* <div
            className={[
              styles.chip,
              geographies.includes("other") ? styles.selected : "",
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => toggleMulti("other", setGeographies)}
            role="button"
            tabIndex={0}
          >
            ✏️ Other region
          </div> */}

          {/* {geographies.includes("other") && (
            <div
              className={styles.otherInputWrap}
              style={{ display: "block" }}
            >
              <input
                className={styles.otherInput}
                placeholder="e.g. Middle East, Central Asia, Eastern Europe…"
                type="text"
                value={otherGeo}
                onChange={(e) => setOtherGeo(e.target.value)}
              />
            </div>
          )} */}
        </div>
      </div>
    </div>
  );
}