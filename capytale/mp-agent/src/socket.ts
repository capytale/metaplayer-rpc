import { createMetaplayerLink } from '@capytale/contract-link/lib/mp-link';
import {
    createSocket,
    type Socket,
    type IdsOf,
    type Implementations as GenericImplementations,
    type Provider,
} from '@capytale/contract-socket';
import type { Collection } from '@capytale/contract-type';
import type { CapytaleContracts } from '@capytale/contracts';

const name = 'mp-agent';
declare const __LIB_VERSION__: string

const socketSymbol = Symbol('socket');

/**
 * Renvoie le socket du *MetaPlayer*.
 *
 * @typeParam CC - La collection de contrats.
 * @param appIframe - l'iFrame de l'*Application*.
 * @param appOrigin - l'origine de l'*Application*.
 * @returns le socket du *MetaPlayer*.
 *
 * Le socket est mis en cache sur l'iframe. Il se ferme automatiquement quand
 * l'iframe est retirée du DOM (constaté au premier message reçu ensuite par la
 * fenêtre). `socket.close()` permet une fermeture immédiate. Dans les deux cas,
 * le cache est vidé : un appel ultérieur à `getSocket` crée un nouveau socket.
 *
 * Non supporté : déplacer l'iframe dans le DOM, ou la recharger sans la retirer
 * (le navigateur crée alors une nouvelle fenêtre que ce socket ne sait pas suivre).
 */
function getSocket<CC extends Collection = CapytaleContracts>(appIframe: HTMLIFrameElement, appOrigin?: string): Socket<CC, 'metaplayer'>;
function getSocket<CC extends Collection = CapytaleContracts>(appIframe: any, appOrigin?: string): Socket<CC, 'metaplayer'> {
    if (appIframe[socketSymbol] != null) return appIframe[socketSymbol];
    const socket = createSocket<CC, 'metaplayer'>(createMetaplayerLink(name, appIframe, appOrigin, () => {
        if (appIframe[socketSymbol] === socket) delete appIframe[socketSymbol];
    }));
    appIframe[socketSymbol] = socket;
    return socket;
}

export { getSocket }

export type Implementations<
    Ids extends IdsOf<CC>[],
    CC extends Collection = CapytaleContracts
> = GenericImplementations<Ids, CC, 'metaplayer'>;

export type Implementation<
    Id extends IdsOf<CC>,
    CC extends Collection = CapytaleContracts
> = Provider<CC, Id, 'metaplayer'>;

/**
 * Réexport de `transfer` de comlink : marque des objets *Transferable*
 * (ArrayBuffer, MessagePort, ImageBitmap…) pour qu'ils soient transférés
 * plutôt que copiés lors d'un appel distant.
 *
 * @example
 * await remote.send(transfer(buffer, [buffer]));
 */
export { transfer } from 'comlink';
