import type { INodePropertyOptions, INodeProperties } from 'n8n-workflow';
import { accountScopeResourceOptions, accountScopeDescription } from './account';
import { agencyResourceOptions, agencyDescription } from './agency';

/**
 * All resources of the Dialora node, grouped by API scope. The n8n resource dropdown stays flat — the
 * grouping is organizational: `account/` holds resources inside one account (calls, contacts, campaigns,
 * agents), `agency/` the agency-only ones (users, plans, subscriptions).
 *
 * To add a scope: create `resources/<scope>/` with its own `index.ts` exporting
 * `<scope>ResourceOptions` + `<scope>Description`, then spread both below. Same credential
 * for everything — Dialora uses one `dlr_…` key format across all scopes.
 */
export const resourceOptions: INodePropertyOptions[] = [
	...accountScopeResourceOptions,
	...agencyResourceOptions,
];

export const dialoraDescription: INodeProperties[] = [
	...accountScopeDescription,
	...agencyDescription,
];
