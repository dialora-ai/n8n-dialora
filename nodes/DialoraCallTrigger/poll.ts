import type { IDataObject } from 'n8n-workflow';

/** Statuses a call ends in, spelled as `GET /calls?status=` takes them (at most 10 per request). */
export const ENDED_STATUSES = [
	'completed',
	'voicemail',
	'call-disconnected',
	'no-answer',
	'busy',
	'failed',
	'canceled',
	'balance-low',
	'blocked',
];

/** How long a completed call may wait for its summary before it is emitted without one. */
export const ANALYSIS_WAIT_MS = 10 * 60 * 1000;

/** Emitted call IDs are remembered this long, so a call updated again later is not emitted twice. */
export const EMITTED_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface PollState {
	cursor?: string;
	emitted?: Record<string, number>;
	pending?: string[];
}

/**
 * A completed call's summary and extracted data arrive a little after the call ends. Hold it back until they
 * do, but never longer than ANALYSIS_WAIT_MS after its last update (some agents have no analysis at all).
 */
export function shouldWaitForAnalysis(
	call: IDataObject,
	waitForAnalysis: boolean,
	now: number,
): boolean {
	return (
		waitForAnalysis &&
		call.status === 'completed' &&
		(call.summary === null || call.summary === undefined) &&
		now - Date.parse(String(call.updated_at)) < ANALYSIS_WAIT_MS
	);
}

/** Calls to look at this poll: listed ones not emitted yet, then the ones still waiting for analysis. */
export function callsToCheck(rows: IDataObject[], state: PollState): string[] {
	const emitted = state.emitted ?? {};
	const ids: string[] = [];

	for (let index = 0; index < rows.length; index++) {
		const id = String(rows[index]?.id ?? '');

		if (id !== '' && emitted[id] === undefined && !ids.includes(id)) ids.push(id);
	}

	const pending = state.pending ?? [];

	for (let index = 0; index < pending.length; index++) {
		const id = pending[index];

		if (id !== undefined && emitted[id] === undefined && !ids.includes(id)) ids.push(id);
	}

	return ids;
}

/** The latest `updated_at` seen; `updated_after` is inclusive, so already-emitted IDs are skipped by callsToCheck. */
export function nextCursor(cursor: string, rows: IDataObject[]): string {
	let latest = cursor;

	for (let index = 0; index < rows.length; index++) {
		const updatedAt = rows[index]?.updated_at;

		if (typeof updatedAt === 'string' && Date.parse(updatedAt) > Date.parse(latest))
			latest = updatedAt;
	}

	return latest;
}

export function pruneEmitted(emitted: Record<string, number>, now: number): Record<string, number> {
	const kept: Record<string, number> = {};
	const ids = Object.keys(emitted);

	for (let index = 0; index < ids.length; index++) {
		const id = ids[index];
		const at = id === undefined ? undefined : emitted[id];

		if (id !== undefined && at !== undefined && now - at < EMITTED_TTL_MS) kept[id] = at;
	}

	return kept;
}
