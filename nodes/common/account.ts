import type { IDisplayOptions, INodeProperties } from 'n8n-workflow';

/**
 * How a route uses `account_id` (see the backend's `public-api-account-query.dto.ts`):
 * - `filter`: a list; an agency key that leaves it empty covers every account.
 * - `target`: a create; an agency key must name the account.
 * - `resource`: one item by ID; the request acts in the account that owns the item.
 */
export type AccountVariant = 'filter' | 'target' | 'resource';

const ACCOUNT_KEY_NOTE =
	'Leave empty with an account API key, which always acts in its own account.';

const DESCRIPTIONS: Record<AccountVariant, string> = {
	filter: `Only results from this account. With an agency API key, leave empty to cover every account. ${ACCOUNT_KEY_NOTE}`,
	target: `Account to create it in. Required with an agency API key. ${ACCOUNT_KEY_NOTE}`,
	resource: `Optional: the account the item belongs to. ${ACCOUNT_KEY_NOTE}`,
};

/**
 * The `Account` field, sent as the `account_id` query parameter and left out when empty. Never `required`:
 * an account API key must leave it empty. Dropdowns of agents, numbers, groups and campaigns read it to
 * list only that account's items.
 */
export function accountField(
	show: IDisplayOptions['show'],
	variant: AccountVariant,
): INodeProperties {
	return {
		displayName: 'Account',
		name: 'accountId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		displayOptions: { show },
		description: DESCRIPTIONS[variant],
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: { searchListMethod: 'searchAccounts', searchable: true },
			},
			{
				displayName: 'ID',
				name: 'id',
				type: 'string',
				placeholder: 'e.g. cm9x1a2b30001efgh87654321',
			},
		],
		routing: {
			send: {
				type: 'query',
				property: 'account_id',
				value: '={{ $parameter.accountId || undefined }}',
			},
		},
	};
}
