# Build CDN de app-agent et mp-agent

Ce paquet (privé, non publié sur npm) construit les versions de
[`@capytale/app-agent`](../app-agent/) et [`@capytale/mp-agent`](../mp-agent/)
distribuées par le CDN de Capytale sous forme de modules ES.

## Pourquoi importer depuis le CDN plutôt que bundler

Une *Application* tierce peut inclure `@capytale/app-agent` dans son propre
bundle. Nous recommandons plutôt de l'**importer depuis le CDN**.

La raison n'est pas le cache : les navigateurs ont tendance à cloisonner
leur cache par origine, et le partage d'un même fichier entre sites n'est
plus garanti.

La vraie raison est la **maintenance**. Quand nous faisons évoluer la couche
RPC (corrections, nouveaux contrats, changements internes du protocole entre
*MetaPlayer* et *Application*), une application qui importe l'agent depuis le
CDN en profite immédiatement. Nous n'avons pas à demander aux développeurs de
chaque application tierce de reconstruire et redéployer leur bundle.

## Versions disponibles

Le CDN ne publie qu'**une version par `major.minor`** : la dernière version
patch de cette branche. Une nouvelle version patch remplace la précédente
sous la même URL.

```
<CDN_URL>/capytale/contracts/<major>.<minor>/app-agent.min.js
<CDN_URL>/capytale/contracts/<major>.<minor>/mp-agent.min.js
```

Il n'est pas possible d'épingler une version patch précise.

> **Cache** : le CDN doit servir ces fichiers avec un `Cache-Control` court
> (`max-age=3600`), sans quoi un patch peut mettre des semaines à se propager.

Le CDN héberge aussi **comlink**, dont dépendent les deux agents. Contrairement
aux agents, il est publié **au niveau patch** (version exacte, jamais
remplacée) :

```
<CDN_URL>/comlink/<major>.<minor>.<patch>/comlink.min.js
```

Les agents importent la version exacte de comlink avec laquelle ils ont été
construits.

## Engagement de stabilité

Puisque les applications chargent du code que nous mettons à jour sans les
prévenir, l'API publique des agents doit rester **stable** :

- **patch** (`1.0.x`) : corrections et évolutions internes uniquement.
  Aucun changement de l'API exportée ni de son comportement observable.
  Ces versions sont déployées sans intervention des applications.
- **minor** (`1.x`) : ajouts rétrocompatibles (nouvel export, nouveau
  paramètre optionnel). Une application doit changer son URL pour en profiter.
- **major** : changement incompatible. À éviter autant que possible.

L'API exportée aujourd'hui :

| Module      | Exports                   |
| ----------- | ------------------------- |
| `app-agent` | `getSocket`, `transfer`   |
| `mp-agent`  | `getSocket`, `transfer`   |

Toute modification de ces exports ou de leurs signatures relève au minimum
d'une version minor. Les contrats eux-mêmes sont versionnés séparément (voir
le [README principal](../../README.md)) : ajouter une version de contrat ne
casse pas l'API des agents.

Le **protocole entre `mp-agent` et `app-agent`** doit lui aussi rester
rétrocompatible : certaines applications embarquent `app-agent` dans leur
propre bundle au lieu de le charger depuis le CDN, et ne suivent donc pas
ses mises à jour. De plus, même quand une application charge `app-agent`
depuis le CDN en production, ses développeurs utilisent probablement une
version installée via npm sur leur serveur de développement. Une nouvelle version de `mp-agent` doit continuer à
dialoguer avec toutes les versions d'`app-agent` déjà publiées.

### Évolutions prévues

- **Sonde de focus** : l'agent côté application observera le focus dans
  l'iframe et le remontera au *MetaPlayer*, qui aura ainsi une vision du focus
  sur le couple *MetaPlayer* / *Application*. Cette évolution n'implique
  **aucun changement de l'API de `app-agent`** : elle sera livrée en version
  patch, sans action des applications tierces. C'est exactement le cas
  d'usage qui justifie l'import depuis le CDN.

## Utilisation côté application

### Avec Vite (recommandé)

Le code importe le paquet npm comme d'habitude ; au build de production, un
alias le remplace par l'URL du CDN :

```js
import { getSocket } from '@capytale/app-agent';

const socket = getSocket();
```

```ts
// vite.config.ts
import { defineConfig, loadEnv } from 'vite';
import appAgentInfo from '@capytale/app-agent/package.json' with { type: 'json' };

export default defineConfig(({ command, mode }) => {
  const config = { /* ... */ };
  if (command === 'build') {
    const cdnBase = loadEnv(mode, process.cwd(), '').CDN_URL;
    if (cdnBase) {
      const v = appAgentInfo.version.split('.').slice(0, 2).join('.');
      config.resolve = {
        alias: [{
          find: /^@capytale\/app-agent$/,
          replacement: `${cdnBase}/capytale/contracts/${v}/app-agent.min.js`,
        }],
      };
    } else if (mode === 'production') {
      console.warn('CDN_URL non défini : app-agent est inclus dans le bundle');
    }
  }
  return config;
});
```

`@capytale/app-agent` est installé en dépendance normale. Ce choix a plusieurs
avantages :

- **Le typage est direct.** Les types viennent du paquet, sans déclaration de
  module distant.
- **La version est calculée.** Le `major.minor` de l'URL vient du paquet
  installé : mettre à jour la dépendance met à jour l'URL.
- **Le dev reste local.** `vite serve` utilise le paquet npm, avec HMR et
  sourcemaps, et ne dépend pas du réseau. On évite aussi les blocages du
  navigateur quand une page servie depuis une adresse privée (backend de dev)
  charge des ressources publiques, et inversement (cf.
  [Accès au réseau local](#accès-au-réseau-local-firefox-chrome)).
- **Le CDN est optionnel.** Sans `CDN_URL`, l'agent est inclus dans le bundle
  (tests, environnement hors ligne).

Points de vigilance :

- **Oublier `CDN_URL` ne casse rien, mais l'appli ne reçoit plus les patchs
  du CDN.** D'où l'avertissement dans l'exemple ci-dessus.
- **Le dev et la prod n'exécutent pas le même agent.** En dev, c'est la
  version npm installée ; en prod, le dernier patch publié sur le CDN. Pour
  tester la version CDN, voir [Tester avant déploiement](#tester-avant-déploiement).
- **L'alias doit être exact** (regex ancrée). Un alias en chaîne remplace un
  préfixe et transformerait aussi les imports de sous-chemins.
- **comlink n'a pas besoin d'alias.** L'agent publié sur le CDN importe
  lui-même comlink depuis le CDN, et Vite ne voit pas cet import. Un alias ne
  sert que si l'application importe aussi `comlink` directement : il faut
  alors le pointer vers `<CDN_URL>/comlink/<version>/comlink.min.js`, avec
  **la même version que celle de l'agent**. Sinon le navigateur charge deux
  instances, chacune avec ses propres `transferHandlers`. Ne pas lire cette
  version dans `comlink/package.json` si comlink n'est pas une dépendance
  directe : avec pnpm (ou Yarn PnP), ce fichier n'est pas accessible depuis
  la racine du projet, et `vite.config.ts` échouerait au chargement.

### Sans bundler, ou avec un autre outil

Importer directement l'URL du CDN :

```js
import { getSocket } from '<CDN_URL>/capytale/contracts/1.0/app-agent.min.js';

const socket = getSocket();
```

Pour le typage TypeScript, installer `@capytale/app-agent` en dépendance de
développement et déclarer le module distant, par exemple :

```ts
// cdn-agent.d.ts
declare module '<CDN_URL>/capytale/contracts/1.0/app-agent.min.js' {
  export * from '@capytale/app-agent';
}
```

L'URL écrite dans ce fichier de déclaration doit rester identique à celle
utilisée dans le code.

### Version chargée

Au chargement, l'agent écrit sa version exacte dans la console
(`[app-agent@1.0.14] loaded`), ce qui permet de savoir quelle version patch
tourne réellement.

## Contenu du build

| Fichier                       | Rôle                                         |
| ----------------------------- | -------------------------------------------- |
| `lib/app-agent.js`            | build Vite (non minifié)                     |
| `lib/mp-agent.js`             | build Vite (non minifié)                     |
| `lib/app-agent.min.js`        | point d'entrée à servir, minifié             |
| `lib/mp-agent.min.js`         | point d'entrée à servir, minifié             |
| `lib/chunk-*.min.js`          | code commun aux deux agents (code splitting) |

Les chunks partagés doivent être déployés **avec** les points d'entrée, dans
le même dossier.

Si la variable `CDN_URL` est définie (`.env` ou `.env.local` dans
`capytale/`, cf. `.env.exemple` ; en prod `https://cdn.ac-paris.fr`), `comlink` n'est pas inclus dans le bundle : il est importé
depuis `<CDN_URL>/comlink/<version>/comlink.min.js`.

## Construire

```sh
npm run build   # tsc + vite build, puis minification esbuild
npm run clean   # supprime lib/
```

Les versions embarquées sont celles de `@capytale/app-agent` et
`@capytale/mp-agent` résolues dans `devDependencies`. Pour publier une
nouvelle version sur le CDN, mettre ces dépendances à jour puis reconstruire.

## Tester avant déploiement

`npm run serve` lance un faux CDN local (HTTPS, port 3000) qui sert `lib/`
sous `/capytale/contracts/<major>.<minor>/` (version lue dans
`@capytale/app-agent`) et proxifie tout le reste vers le vrai CDN.
Les applications tierces chargent ainsi le nouvel agent sans changement côté
CDN.

```sh
CAPDEV_CDN_IP=<ip réelle du CDN> \
CAPDEV_SSL_CERT=<cert.pem> CAPDEV_SSL_KEY=<key.pem> \
npm run serve
```

Prérequis : `cdn.ac-paris.fr` résolu sur `127.0.0.1` / `::1` (hosts), 443
redirigé vers 3000 (script `dev-redirect`), certificat pour
`cdn.ac-paris.fr` accepté par le navigateur (ouvrir une fois
`https://cdn.ac-paris.fr/` dans un onglet pour ajouter l'exception).
`CAPDEV_CDN_IP` ne doit pas être une adresse locale (le serveur
refuse de démarrer). Options : `PORT`, `CDN_AGENT_VERSION` (ex. `1.0`).
Une version de comlink pas encore publiée apparaîtra en `PROXY 404` dans le log.

### Accès au réseau local (Firefox, Chrome)

Le navigateur voit une page publique charger du contenu depuis une adresse
locale (`cdn.ac-paris.fr` → `127.0.0.1`) : c'est le *Local Network Access*,
soumis à une autorisation par site. Dans une iframe, **aucune demande n'est
affichée** : le chargement est bloqué silencieusement, car l'autorisation
n'est pas déléguée à l'iframe. Solutions :

- ouvrir une fois l'application seule (hors iframe) dans un onglet et
  accepter la demande ; l'autorisation est ensuite mémorisée pour ce site,
  y compris dans l'iframe ;
- ou désactiver le contrôle le temps des tests :
  - Firefox : dans `about:config`, chercher `lna` et désactiver les
    préférences `network.lna.*` ;
  - Chrome : `chrome://flags/#local-network-access-check` → *Disabled*.
