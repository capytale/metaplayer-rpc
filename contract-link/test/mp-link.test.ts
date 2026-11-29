import { describe, test, expect, vi, afterEach, beforeAll } from 'vitest';
import { createMetaplayerLink } from '../src/mp-link';

// Node : globalThis n'est pas un EventTarget, on simule celui de la fenêtre parente.
beforeAll(() => {
    const target = new EventTarget();
    const g: any = globalThis;
    g.addEventListener = target.addEventListener.bind(target);
    g.removeEventListener = target.removeEventListener.bind(target);
    g.dispatchEvent = target.dispatchEvent.bind(target);
});

const ORIGIN = 'https://app.example';

function fakeIframe(withWindow = true) {
    const win = { postMessage: vi.fn() };
    const iframe: any = { contentWindow: withWindow ? win : null, isConnected: true };
    return { iframe: iframe as HTMLIFrameElement, win };
}

function send(source: any, data: any, origin = ORIGIN) {
    const ev: any = new Event('message');
    ev.data = data;
    ev.source = source;
    ev.origin = origin;
    globalThis.dispatchEvent(ev);
}

function callDeclare(id: string, ids: any[]) {
    return {
        id, type: 'APPLY', path: ['declare'],
        argumentList: [{ type: 'RAW', value: ids }],
    };
}

const flush = () => new Promise(r => setTimeout(r, 0));

describe('createMetaplayerLink', () => {
    afterEach(() => vi.restoreAllMocks());

    test('ne traite que les messages de sa propre iframe', async () => {
        const a = fakeIframe();
        const b = fakeIframe();
        const linkA = createMetaplayerLink('A', a.iframe, ORIGIN);
        const linkB = createMetaplayerLink('B', b.iframe, ORIGIN);
        const onA = vi.fn(), onB = vi.fn();
        linkA.onDeclare = onA;
        linkB.onDeclare = onB;

        send(a.win, callDeclare('1', [{ name: 'x' }]));
        await flush();

        expect(onA).toHaveBeenCalledOnce();
        expect(onB).not.toHaveBeenCalled();
        expect(a.win.postMessage).toHaveBeenCalled();
        expect(b.win.postMessage).not.toHaveBeenCalled();
        linkA.close!(); linkB.close!();
    });

    test("ignore une origine différente", async () => {
        const a = fakeIframe();
        const link = createMetaplayerLink('A', a.iframe, ORIGIN);
        const on = vi.fn();
        link.onDeclare = on;
        send(a.win, callDeclare('1', []), 'https://evil.example');
        await flush();
        expect(on).not.toHaveBeenCalled();
        link.close!();
    });

    test('close() retire tous les écouteurs et est idempotent', () => {
        const add = vi.spyOn(globalThis, 'addEventListener');
        const remove = vi.spyOn(globalThis, 'removeEventListener');
        const a = fakeIframe();
        const link = createMetaplayerLink('A', a.iframe, ORIGIN);
        const added = add.mock.calls.map(c => c[1]);
        expect(added.length).toBe(2);
        link.close!();
        link.close!();
        const removed = remove.mock.calls.map(c => c[1]);
        expect(new Set(removed)).toEqual(new Set(added));
        expect(() => link.done()).toThrow(/closed/);
    });

    test("après close(), les messages de l'iframe sont ignorés", async () => {
        const a = fakeIframe();
        const link = createMetaplayerLink('A', a.iframe, ORIGIN);
        const on = vi.fn();
        link.onDeclare = on;
        link.close!();
        send(a.win, callDeclare('1', []));
        await flush();
        expect(on).not.toHaveBeenCalled();
    });

    test('fonctionne quand contentWindow est null à la création', async () => {
        const { iframe, win } = fakeIframe(false);
        const link = createMetaplayerLink('A', iframe, ORIGIN);
        const on = vi.fn();
        link.onDeclare = on;
        (iframe as any).contentWindow = win; // chargement de l'iframe
        send(win, callDeclare('1', []));
        await flush();
        expect(on).toHaveBeenCalledOnce();
        expect(win.postMessage).toHaveBeenCalled();
        link.close!();
    });

    test("se ferme au premier message reçu après le retrait de l'iframe", async () => {
        const remove = vi.spyOn(globalThis, 'removeEventListener');
        const a = fakeIframe();
        const b = fakeIframe();
        const onClose = vi.fn();
        const linkA = createMetaplayerLink('A', a.iframe, ORIGIN, onClose);
        const on = vi.fn();
        linkA.onDeclare = on;

        (a.iframe as any).isConnected = false;
        (a.iframe as any).contentWindow = null;
        expect(onClose).not.toHaveBeenCalled();

        send(b.win, callDeclare('1', []));
        await flush();
        expect(onClose).toHaveBeenCalledOnce();
        expect(remove).toHaveBeenCalledTimes(2);
        expect(() => linkA.done()).toThrow(/closed/);

        linkA.close!();
        expect(onClose).toHaveBeenCalledOnce();
    });

    test("ne se ferme pas avant la première insertion de l'iframe", async () => {
        const a = fakeIframe(false);
        (a.iframe as any).isConnected = false;
        const onClose = vi.fn();
        const link = createMetaplayerLink('A', a.iframe, ORIGIN, onClose);
        const on = vi.fn();
        link.onDeclare = on;

        send(fakeIframe().win, callDeclare('1', []));
        await flush();
        expect(onClose).not.toHaveBeenCalled();

        (a.iframe as any).isConnected = true;
        (a.iframe as any).contentWindow = a.win;
        send(a.win, callDeclare('2', []));
        await flush();
        expect(on).toHaveBeenCalledOnce();

        (a.iframe as any).isConnected = false;
        send(fakeIframe().win, callDeclare('3', []));
        await flush();
        expect(onClose).toHaveBeenCalledOnce();
    });

    test('close() appelle onClose une seule fois', () => {
        const onClose = vi.fn();
        const link = createMetaplayerLink('A', fakeIframe().iframe, ORIGIN, onClose);
        link.close!();
        link.close!();
        expect(onClose).toHaveBeenCalledOnce();
    });
});
