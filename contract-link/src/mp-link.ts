import { prefixMsg, type Link } from '@capytale/contract-socket';

import { expose, wrap, proxy, releaseProxy, type Endpoint, type Remote } from 'comlink';

type ClosableEndpoint = Endpoint & { close(): void };

/**
 * Endpoint lié à une iframe : n'accepte que les messages dont la source est
 * la fenêtre courante de l'iframe (et l'origine attendue).
 * `contentWindow` est lu à chaque message, ce qui couvre le cas où il est
 * encore `null` à la création et les rechargements de l'iframe.
 */
function iframeEndpoint(appIframe: HTMLIFrameElement, appOrigin?: string): ClosableEndpoint {
    let closed = false;
    const wrappers = new Map<EventListenerOrEventListenerObject, EventListener>();
    return {
        postMessage(message: any, transfer?: Transferable[]) {
            if (closed) return;
            const w = appIframe.contentWindow;
            if (w == null) return;
            w.postMessage(message, appOrigin ?? '*', transfer);
        },
        addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
            if (closed || wrappers.has(listener)) return;
            const wrapper: EventListener = (ev) => {
                const mev = ev as MessageEvent;
                if (mev.source == null || mev.source !== appIframe.contentWindow) return;
                if (appOrigin != null && appOrigin !== '*' && mev.origin !== appOrigin) return;
                if (typeof listener === 'function') listener(ev);
                else listener.handleEvent(ev);
            };
            wrappers.set(listener, wrapper);
            globalThis.addEventListener(type, wrapper);
        },
        removeEventListener(type: string, listener: EventListenerOrEventListenerObject) {
            const wrapper = wrappers.get(listener);
            if (wrapper == null) return;
            wrappers.delete(listener);
            globalThis.removeEventListener(type, wrapper);
        },
        close() {
            if (closed) return;
            closed = true;
            for (const wrapper of wrappers.values()) {
                globalThis.removeEventListener('message', wrapper);
            }
            wrappers.clear();
        },
    };
}

export function createMetaplayerLink(name: string, appIframe: HTMLIFrameElement, appOrigin?: string): Link {
    let _Ready = false;
    let _onDeclare: undefined | Link['onDeclare'];
    let _onDone: undefined | Link['onDone'];
    let _onProvide: undefined | Link['onProvide'];
    function pm(m: string): string {
        return prefixMsg(name, m);
    }

    let remote: undefined | Remote<{
        declare(ids: any[]): void;
        done(): void;
        provide(name: any, version: any, i: any): void;
    }>;
    const endpoint = iframeEndpoint(appIframe, appOrigin);
    let closed = false;
    expose({
        ready() {
            _Ready = true;
        },
        declare(ids: { name: string, version?: number }[]) {
            if (_onDeclare == null) throw new Error(pm('No handler for declare'));
            _onDeclare(ids);
        },
        done() {
            if (_onDone == null) throw new Error(pm('No handler for done'));
            _onDone();
        },
        provide(name: string, version: number, i: any) {
            if (_onProvide == null) throw new Error(pm('No handler for provide'));
            _onProvide(name, version, i);
        }
    }, endpoint);
    remote = wrap<{
        declare(ids: any[]): void;
        done(): void;
        provide(name: any, version: any, i: any): void;
    }>(endpoint);

    return {
        declare: (ids) => {
            if (remote == null) throw new Error(pm(closed ? 'Link closed' : 'No connection to remote'));
            return remote.declare(ids);
        },
        done: () => {
            if (remote == null) throw new Error(pm(closed ? 'Link closed' : 'No connection to remote'));
            return remote.done();
        },
        provide: (name, version, i) => {
            if (remote == null) throw new Error(pm(closed ? 'Link closed' : 'No connection to remote'));
            return remote.provide(name, version, proxy(i));
        },
        get name() {
            return name;
        },
        get isReady() {
            return _Ready;
        },
        set onDeclare(value: (ids: { name: string, version?: number }[]) => void) {
            _onDeclare = value;
        },
        set onDone(value: () => void) {
            _onDone = value;
        },
        set onProvide(value: (name: string, version: number, i: any) => void) {
            _onProvide = value;
        },
        close() {
            if (closed) return;
            closed = true;
            const r = remote;
            remote = undefined;
            try {
                r?.[releaseProxy]();
            } catch {
                // L'iframe peut déjà avoir disparu : on ferme quand même.
            }
            endpoint.close();
        }
    };
}
