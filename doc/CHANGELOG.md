# Changelog

Historique des changements du monorepo, du plus récent au plus ancien.
Les packages publiés sont indiqués avec leur version. Les packages privés
(`contract-link`, `contract-socket`, etc.) sont embarqués dans les agents et
cités pour mémoire.

## Non publié

### `@capytale/app-agent`, `@capytale/mp-agent`

#### Changé

- **`@capytale/contracts` passe en `peerDependencies`** (`^1.2.1`). Les agents
  n'utilisent contracts que pour le typage : avec une dépendance peer, ils
  utilisent la version installée par l'application, et un nouveau contrat est
  utilisable sans republier les agents. npm 7+ et pnpm 8+ installent les peers
  automatiquement. `comlink` reste une dépendance normale (détail
  d'implémentation ; utiliser le `transfer` réexporté par l'agent). Le code
  exécuté et la build CDN sont inchangés.

## 2026-11-30 — Publication npm

- `@capytale/contracts` 1.2.1 publié sur npm depuis le commit
  `24a91621d81e58c82b041049deb6b55cb9aee35d`.

## 2026-11-30 — `@capytale/contracts` 1.2.1

### Ajouté

- **Variante `binary`** pour `simple-content`, `simple-content-eval` (V1 et V2),
  `separate-contents` et `separate-contents-eval` (V1 et V2). Les contenus sont
  des `ArrayBuffer`. L'émetteur peut les transférer plutôt que les copier en les
  enveloppant avec `transfer(buf, [buf])` ; sans `transfer`, le buffer est copié.
  `separate-dual-contents` n'a pas de variante `binary` (non supportée par le
  backend).

## 2026-11-30 — Publication npm

- `@capytale/app-agent` 1.0.14 et `@capytale/mp-agent` 1.0.14 publiés sur npm
  depuis le commit `8c061bf8d39a468e02a5df0f169237ed05d9de8f`.

## 2026-11-29 — `@capytale/app-agent` 1.0.14

### Ajouté

- **Réexport de `transfer` (comlink).** `import { transfer } from '@capytale/app-agent'`
  permet de transférer des objets *Transferable* (`ArrayBuffer`, `MessagePort`,
  `ImageBitmap`…) plutôt que de les copier :
  `remote.send(transfer(buffer, [buffer]))`. Disponible aussi dans la build CDN.

## 2026-11-29 — `@capytale/mp-agent` 1.0.14

### Changé

- **Fermeture automatique du socket au retrait de l'iframe.** Si l'iframe de
  l'*Application* quitte le DOM, son socket se ferme de lui-même au premier
  message reçu ensuite par la fenêtre du *MetaPlayer*, quelle que soit sa
  source. En pratique, c'est le handshake de l'iframe qui la remplace. Les
  écouteurs sont alors retirés, l'interface distante est libérée et le cache de
  `getSocket` est vidé.
- Appeler `socket.close()` n'est donc plus nécessaire. L'utilisation de
  `getSocket` redevient identique à celle de la 1.0.12. `close()` reste
  disponible pour une fermeture immédiate.

### Ajouté

- **Réexport de `transfer` (comlink).** `import { transfer } from '@capytale/mp-agent'`
  permet de transférer des objets *Transferable* (`ArrayBuffer`, `MessagePort`,
  `ImageBitmap`…) plutôt que de les copier :
  `remote.send(transfer(buffer, [buffer]))`. Disponible aussi dans la build CDN.

### Limites connues

- Déplacer l'iframe dans le DOM n'est pas supporté : le navigateur la recharge
  et le socket ne suit pas la nouvelle fenêtre.
- Recharger l'iframe sans la retirer du DOM (changement de `src`,
  `location.reload()`) n'est pas supporté non plus. Pour repartir de zéro, il
  faut remplacer l'élément iframe.
- Tant qu'aucun message n'arrive, un socket dont l'iframe a été retirée reste en
  mémoire. Il ne peut y en avoir qu'un par iframe retirée.

### Interne

- `contract-link` : `createMetaplayerLink` accepte un 4ᵉ paramètre optionnel
  `onClose`, appelé une seule fois quel que soit le déclencheur de la fermeture.

## 2026-11-28 — `@capytale/mp-agent` 1.0.13

### Corrigé

- **Filtre des messages sur leur source.** Jusqu'ici seule l'origine était
  vérifiée. Avec deux iframes de même origine, chaque socket traitait aussi les
  messages `declare`/`provide` de l'autre : le second récupérait l'interface de
  la première iframe, puis rejetait le `provide` de la sienne (« already
  provided »), sans rien afficher dans la console. Désormais, seuls les
  messages dont `ev.source` est la fenêtre courante de l'iframe sont traités.
- **Fuite d'écouteurs.** Chaque socket laissait 2 écouteurs `message` sur la
  fenêtre parente, jamais retirés.

### Ajouté

- `socket.close()` côté *MetaPlayer* : retire les écouteurs, libère l'interface
  distante et vide le cache de `getSocket`, si bien qu'un appel ultérieur crée
  un nouveau socket. Idempotent. Il n'est typé que côté *MetaPlayer*.

### Changé

- Le lien ne se reconnecte plus sur `onload` de l'iframe : la connexion est
  établie une seule fois. `contentWindow` est relu à chaque message, ce qui
  couvre le cas où il vaut encore `null` à la création.

### Interne

- `contract-link` 1.1.0 : endpoint lié à l'iframe (filtre source et origine),
  `Link.close()`.
- `contract-socket` 1.2.0 : `Link.close?()` optionnel et `Socket.close()`.
