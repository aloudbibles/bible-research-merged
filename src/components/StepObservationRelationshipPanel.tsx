import { useEffect, useState } from "react";
import type {
  L2StepObservationReadModel,
  L3StepRelationshipReadModel,
  PilotStepAddress,
  RuthL2L3PilotCapability,
} from "../application/l2l3/ruthL2L3ReadModel.js";
import type {
  StepAnalysisAdapter,
  StepAnalysisModel,
} from "../application/l2l3/crossWorkAnalysisAdapter.js";
import type { ApprovedAnalysisPackageRegistry } from "../application/l2l3/approvedAnalysisPackage.js";

type TabId = "observation" | "relationship";

type L2State =
  | { readonly kind: "loading" }
  | { readonly kind: "unavailable" }
  | { readonly kind: "ready"; readonly model: L2StepObservationReadModel };

type L3State =
  | { readonly kind: "loading" }
  | { readonly kind: "unavailable" }
  | { readonly kind: "ready"; readonly model: L3StepRelationshipReadModel };

export const L2_UNAVAILABLE_MESSAGE = "本段暂无已批准的观察数据。";
export const L3_UNAVAILABLE_MESSAGE = "本段暂无已批准的关系分析。";
export const L3_EMPTY_MESSAGE = "当前 Step 暂无关系判断。";

export function StepObservationRelationshipPanel({
  capability,
  address,
  stepAnalysis,
  approvedRegistry,
}: {
  readonly capability?: RuthL2L3PilotCapability;
  readonly address: PilotStepAddress;
  readonly stepAnalysis?: StepAnalysisAdapter;
  readonly approvedRegistry?: ApprovedAnalysisPackageRegistry;
}) {
  const [tab, setTab] = useState<TabId>("observation");
  const [l2, setL2] = useState<L2State>({ kind: "loading" });
  const [l3, setL3] = useState<L3State>({ kind: "loading" });
  const [stepAnalysisState, setStepAnalysisState] =
    useState<{ readonly kind: "loading" } | StepAnalysisModel>({ kind: "loading" });
  const { workCode, bookCode, chapter, stepOrder } = address;

  useEffect(() => {
    let current = true;
    setL2({ kind: "loading" });
    setL3({ kind: "loading" });
    setStepAnalysisState({ kind: "loading" });
    void (async () => {
      if (approvedRegistry && address.workCode === "CUVS") {
        const approvedPackage = approvedRegistry.findPackage({
          sourceWorkCode: "CUVS",
          osisBookCode: address.bookCode,
          chapter: address.chapter,
        });
        if (approvedPackage) {
          const exact = approvedPackage.stepCatalog.findExact({
            workCode: "CUVS",
            bookCode: address.bookCode,
            chapter: address.chapter,
            stepOrder: address.stepOrder,
            startVerse: address.startVerse,
            endVerse: address.endVerse,
          });
          if (exact) {
            const observation = await approvedPackage.l2.readStep({
              workCode: "CUVS",
              bookCode: address.bookCode,
              chapter: address.chapter,
              stepOrder: address.stepOrder,
            });
            if (!current) return;
            if (observation) {
              setL2({ kind: "ready", model: observation });
              try {
                const relationships = await approvedPackage.l3.readForL2Record({
                  workCode: "CUVS",
                  bookCode: address.bookCode,
                  chapter: address.chapter,
                  l2RecordId: observation.recordId,
                });
                if (current) {
                  setL3(relationships.hasApprovedPackage
                    ? { kind: "ready", model: relationships }
                    : { kind: "unavailable" });
                }
              } catch {
                if (current) setL3({ kind: "unavailable" });
              }
              return;
            }
          }
        }
      }
      if (!stepAnalysis && !capability) {
        if (current) {
          setL2({ kind: "unavailable" });
          setL3({ kind: "unavailable" });
        }
        return;
      }
      if (stepAnalysis) {
        try {
          const result = await stepAnalysis.read({
            displayedWorkCode: address.workCode,
            osisBookCode: address.bookCode,
            chapter: address.chapter,
            stepOrder: address.stepOrder,
            startVerse: address.startVerse,
            endVerse: address.endVerse,
          });
          if (!current) return;
          setStepAnalysisState(result);
          if (result.availability === "AVAILABLE") {
            setL2({ kind: "ready", model: result.observation });
            setL3({ kind: "ready", model: result.relationships });
          } else {
            setL2({ kind: "unavailable" });
            setL3({ kind: "unavailable" });
          }
        } catch {
          if (current) {
            setStepAnalysisState({
              availability: "IDENTITY_FAILURE",
              displayedWorkCode: address.workCode,
              sourceWorkCode: null,
              osisBookCode: null,
              reason: "无法确认本段的规范经文地址。",
            });
            setL2({ kind: "unavailable" });
            setL3({ kind: "unavailable" });
          }
        }
        return;
      }
      if (!capability) {
        if (current) {
          setL2({ kind: "unavailable" });
          setL3({ kind: "unavailable" });
        }
        return;
      }
      let observation: L2StepObservationReadModel | null = null;
      try {
        observation = await capability.l2.readStep({ workCode, bookCode, chapter, stepOrder });
      } catch {
        observation = null;
      }
      if (!current) return;
      if (!observation) {
        setL2({ kind: "unavailable" });
        setL3({ kind: "unavailable" });
        return;
      }
      setL2({ kind: "ready", model: observation });
      try {
        const relationships = await capability.l3.readForL2Record({
          workCode, bookCode, chapter, l2RecordId: observation.recordId,
        });
        if (current) {
          setL3(relationships.hasApprovedPackage
            ? { kind: "ready", model: relationships }
            : { kind: "unavailable" });
        }
      } catch {
        if (current) setL3({ kind: "unavailable" });
      }
    })();
    return () => { current = false; };
  }, [capability, stepAnalysis, approvedRegistry, workCode, bookCode, chapter, stepOrder, address.startVerse, address.endVerse]);

  return (
    <div className="step-l2l3-panel" data-testid="step-l2l3-panel">
      {stepAnalysis && !("kind" in stepAnalysisState) && (
        <SourceAttribution model={stepAnalysisState} />
      )}
      <div role="tablist" aria-label="Step 分析视图" className="step-l2l3-tabs">
        <button
          type="button"
          role="tab"
          id="step-l2l3-tab-observation"
          aria-selected={tab === "observation"}
          aria-controls="step-l2l3-tabpanel"
          onClick={() => setTab("observation")}
        >
          观察
        </button>
        <button
          type="button"
          role="tab"
          id="step-l2l3-tab-relationship"
          aria-selected={tab === "relationship"}
          aria-controls="step-l2l3-tabpanel"
          onClick={() => setTab("relationship")}
        >
          关系
        </button>
      </div>
      <div
        role="tabpanel"
        id="step-l2l3-tabpanel"
        aria-labelledby={`step-l2l3-tab-${tab}`}
        className="step-l2l3-tabpanel"
      >
        {tab === "observation"
          ? <ObservationView
              state={l2}
              unavailableReason={stepAnalysis && !("kind" in stepAnalysisState) &&
                stepAnalysisState.availability !== "AVAILABLE" ? stepAnalysisState.reason : null}
            />
          : <RelationshipView
              state={l3}
              unavailableReason={stepAnalysis && !("kind" in stepAnalysisState) &&
                stepAnalysisState.availability !== "AVAILABLE" ? stepAnalysisState.reason : null}
            />}
      </div>
    </div>
  );
}

function SourceAttribution({ model }: { readonly model: StepAnalysisModel }) {
  if (model.availability !== "AVAILABLE") return null;
  return (
    <p className="step-l2l3-source" data-testid="step-l2l3-source">
      <strong>当前经文：</strong>{model.displayedWorkCode}
      {" · "}
      <strong>分析来源：</strong>{model.sourceWorkCode}
      {" · "}
      <strong>映射：</strong>{model.projectionMode === "NATIVE_EXACT"
        ? "原生批准分析"
        : model.projectionKind === "SAME_CANONICAL_RANGE"
          ? "同规范章节目"
          : "审核明确节映射"}
    </p>
  );
}

function ObservationView({
  state,
  unavailableReason,
}: {
  readonly state: L2State;
  readonly unavailableReason?: string | null;
}) {
  if (state.kind === "loading") return <p role="status">加载中…</p>;
  if (state.kind === "unavailable") return <p role="status">{unavailableReason ?? L2_UNAVAILABLE_MESSAGE}</p>;
  const m = state.model;
  return (
    <div className="step-l2l3-observation">
      <p>{m.summary}</p>
      <p><strong>谁</strong>：{m.actor}</p>
      <p><strong>做了什么</strong>：{m.action}</p>
      <p><strong>对象</strong>：{m.target}</p>
      <p><strong>结果状态</strong>：{m.resultingState}</p>
      <p><strong>经文范围</strong>：{m.sourceRange}</p>
      {m.hasReviewIssues && <p role="status">此观察含待复核事项。</p>}
      <details>
        <summary>技术详情</summary>
        <dl>
          <dt>L2 record</dt><dd>{m.recordId}</dd>
          <dt>Step</dt><dd>{m.stepLabel}</dd>
          <dt>Relation order</dt><dd>{m.relationOrder}</dd>
        </dl>
      </details>
    </div>
  );
}

function RelationshipView({
  state,
  unavailableReason,
}: {
  readonly state: L3State;
  readonly unavailableReason?: string | null;
}) {
  if (state.kind === "loading") return <p role="status">加载中…</p>;
  if (state.kind === "unavailable") return <p role="status">{unavailableReason ?? L3_UNAVAILABLE_MESSAGE}</p>;
  const { relationships, hotspots } = state.model;
  if (relationships.length === 0 && hotspots.length === 0) {
    return <p role="status">{L3_EMPTY_MESSAGE}</p>;
  }
  return (
    <div className="step-l2l3-relationships">
      {relationships.map((r) => (
        <section key={r.traitId} aria-label={`${r.actorLabel} ${r.value.label}`}>
          <p>
            <strong>{r.actorLabel}</strong>：{r.value.label}（{r.dimension.label} · {r.polarity.label}）
          </p>
          <p>证据：{r.evidenceLevel.label} · {r.assertionBasis.label} · 置信度 {r.confidence.label}</p>
          <p>{r.explanation}</p>
          <p>支持范围：{r.supportingRanges.join("、")}</p>
          <details>
            <summary>技术详情</summary>
            <dl>
              <dt>Trait</dt><dd>{r.traitId}</dd>
              <dt>Actor</dt><dd>{r.actorId}</dd>
              <dt>Codes</dt>
              <dd>
                {r.dimension.code} / {r.value.code} / {r.polarity.code} / {r.evidenceLevel.code} /{" "}
                {r.assertionBasis.code}
              </dd>
              <dt>Provenance</dt><dd>{r.provenanceClass} · {r.decisionLane}</dd>
            </dl>
          </details>
        </section>
      ))}
      {hotspots.map((h) => (
        <p key={h.hotspotId} role="status">待决解释点：{h.hotspotId}（{h.resolutionStatus}）</p>
      ))}
    </div>
  );
}
