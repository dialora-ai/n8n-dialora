import type { INode } from 'n8n-workflow';

export function fakeNode(): INode {
	return {
		id: 'node-1',
		name: 'Dialora',
		type: 'dialora',
		typeVersion: 1,
		position: [0, 0],
		parameters: {},
	};
}
