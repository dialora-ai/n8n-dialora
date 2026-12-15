import type { INodePropertyOptions, INodeProperties } from 'n8n-workflow';
import { agentDescription } from './agent';
import { callDescription } from './call';
import { campaignDescription } from './campaign';
import { contactDescription } from './contact';
import { contactGroupDescription } from './contactGroup';

/**
 * Resources that live inside an account (workspace): calls, contacts, campaigns, agents. An account API key
 * acts in its own account; an agency key picks one with the Account field on each operation.
 *
 * Only operations that serve a workflow are here (see backend/docs/api/n8n-package-rfc.md, D10). Other
 * routes back the dropdowns in `nodes/common/listSearch.ts`.
 */
export const accountScopeResourceOptions: INodePropertyOptions[] = [
	{ name: 'Agent', value: 'agent' },
	{ name: 'Call', value: 'call' },
	{ name: 'Campaign', value: 'campaign' },
	{ name: 'Contact', value: 'contact' },
	{ name: 'Contact Group', value: 'contactGroup' },
];

export const accountScopeDescription: INodeProperties[] = [
	...agentDescription,
	...callDescription,
	...campaignDescription,
	...contactDescription,
	...contactGroupDescription,
];
