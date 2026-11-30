
import type { AddIdData, CollectionOf } from "@capytale/contract-builder";

import type { SimpleContentV1 } from "./simple-content";
type SimpleContentContracts = [
    AddIdData<SimpleContentV1<string>, { name: "simple-content", variant: "text" }>,
    AddIdData<SimpleContentV1<any>, { name: "simple-content", variant: "json" }>,
    /**
     * Variante binaire : le contenu est un `ArrayBuffer`, qui peut être transféré
     * (plutôt que copié) en l'enveloppant avec `transfer(buf, [buf])`.
     */
    AddIdData<SimpleContentV1<ArrayBuffer>, { name: "simple-content", variant: "binary" }>,
];

import type { SeparateContentsV1 } from "./separate-contents";
type SeparateContentsContracts = [
    AddIdData<SeparateContentsV1<any, any>, { name: "separate-contents", variant: "json" }>,
    AddIdData<SeparateContentsV1<ArrayBuffer, ArrayBuffer>, { name: "separate-contents", variant: "binary" }>,
];

import type { SeparateDualContentsV1 } from "./separate-dual-contents";
// Pas de variante "binary" : non supportée par le backend.
type SeparateDualContentsContracts = [
    AddIdData<SeparateDualContentsV1<any, any, any, any>, { name: "separate-dual-contents", variant: "json" }>,
];

import type { ThemeV1 } from "./theme";
type ThemeContracts = [
    AddIdData<ThemeV1, { name: "theme" }>,
];

import type { TriggerSaveV1 } from "./trigger-save";
type TriggerSaveContracts = [
    AddIdData<TriggerSaveV1, { name: "trigger-save" }>,
];

import type { ReloadV1 } from "./reload";
type ReloadContracts = [
    AddIdData<ReloadV1, { name: "reload" }>,
];

import type { SimpleContentEvalV1, SimpleContentEvalV2 } from "./simple-content-eval";
type SimpleContentEvalContracts = [
    AddIdData<SimpleContentEvalV1<string>, { name: "simple-content-eval", variant: "text" }>,
    AddIdData<SimpleContentEvalV1<any>, { name: "simple-content-eval", variant: "json" }>,
    AddIdData<SimpleContentEvalV1<ArrayBuffer>, { name: "simple-content-eval", variant: "binary" }>,
    AddIdData<SimpleContentEvalV2<string>, { name: "simple-content-eval", variant: "text" }>,
    AddIdData<SimpleContentEvalV2<any>, { name: "simple-content-eval", variant: "json" }>,
    AddIdData<SimpleContentEvalV2<ArrayBuffer>, { name: "simple-content-eval", variant: "binary" }>,
];

import type { SeparateContentsEvalV1, SeparateContentsEvalV2 } from "./separate-contents-eval";
type SeparateContentsEvalContracts = [
    AddIdData<SeparateContentsEvalV1<any, any>, { name: "separate-contents-eval", variant: "json" }>,
    AddIdData<SeparateContentsEvalV1<ArrayBuffer, ArrayBuffer>, { name: "separate-contents-eval", variant: "binary" }>,
    AddIdData<SeparateContentsEvalV2<any, any>, { name: "separate-contents-eval", variant: "json" }>,
    AddIdData<SeparateContentsEvalV2<ArrayBuffer, ArrayBuffer>, { name: "separate-contents-eval", variant: "binary" }>,
];

import type { ModeV1 } from "./mode";
type ModeContracts = [
    AddIdData<ModeV1, { name: "mode" }>,
];

import type { WorkflowV1, WorkflowV2 } from "./workflow";
type WorkflowContracts = [
    AddIdData<WorkflowV1, { name: "workflow" }>,
    AddIdData<WorkflowV2, { name: "workflow" }>,
];

import type { MetaPlayerUIV1 } from "./meta-player-ui";
import type { MetaPlayerEventsV1 } from "./meta-player-events";
type MetaPlayerContracts = [
    AddIdData<MetaPlayerUIV1, { name: "meta-player-ui" }>,
    AddIdData<MetaPlayerEventsV1, { name: "meta-player-events" }>,
];

import type { AntiCheatV1 } from "./anti-cheat";
type AntiCheatContracts = [
  AddIdData<AntiCheatV1, { name: "anti-cheat" }>,
]

import type { LLMV1 } from "./llm";
type LLMContracts = [
  AddIdData<LLMV1, { name: "llm" }>,
]

import type { PreviewV1 } from "./preview";
type PreviewContracts = [
  AddIdData<PreviewV1, { name: "preview" }>,
]

export type CapytaleContracts =
    CollectionOf<SimpleContentContracts> &
    CollectionOf<SeparateContentsContracts> &
    CollectionOf<SeparateDualContentsContracts> &
    CollectionOf<ThemeContracts> &
    CollectionOf<TriggerSaveContracts> &
    CollectionOf<ReloadContracts> &
    CollectionOf<SimpleContentEvalContracts> &
    CollectionOf<SeparateContentsEvalContracts> &
    CollectionOf<ModeContracts> &
    CollectionOf<WorkflowContracts> &
    CollectionOf<MetaPlayerContracts> &
    CollectionOf<AntiCheatContracts> &
    CollectionOf<LLMContracts> &
    CollectionOf<PreviewContracts>;

import type * as Types from "./types";
export type { Types };
