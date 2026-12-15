import type {
	IDataObject,
	ILoadOptionsFunctions,
	INodeListSearchItems,
	INodeListSearchResult,
} from 'n8n-workflow';

interface ListResponse {
	data?: IDataObject[];
	pagination?: { page?: number; has_more?: boolean };
}

interface ListQueryInput {
	filter?: string;
	paginationToken?: string;
	searchable: boolean;
	accountId?: unknown;
}

/**
 * Query for one dropdown page. `q` goes only to routes that support search; the account picked on the
 * node (if any) narrows the list, so an agency key sees only that account's items.
 */
export function buildListQuery(input: ListQueryInput): IDataObject {
	const qs: IDataObject = {
		limit: 100,
		page: input.paginationToken ? Number(input.paginationToken) : 1,
	};
	const filter = input.filter?.trim() ?? '';

	if (input.searchable && filter !== '') {
		qs.q = filter;
	}

	if (typeof input.accountId === 'string' && input.accountId !== '') {
		qs.account_id = input.accountId;
	}

	return qs;
}

export function toSearchResult(
	response: ListResponse,
	toItem: (row: IDataObject) => INodeListSearchItems,
	keep: (row: IDataObject) => boolean = () => true,
): INodeListSearchResult {
	const rows = response.data ?? [];
	const page = response.pagination?.page ?? 1;

	return {
		results: rows.filter(keep).map(toItem),
		paginationToken: response.pagination?.has_more === true ? String(page + 1) : undefined,
	};
}

/** The phone-numbers list has no text search, so the typed filter is matched here, ignoring formatting. */
export function phoneNumberMatches(row: IDataObject, filter: string | undefined): boolean {
	const digits = (filter ?? '').replace(/\D/g, '');

	if (digits === '') {
		return true;
	}

	return String(row.phone_number ?? '')
		.replace(/\D/g, '')
		.includes(digits);
}

function currentAccountId(context: ILoadOptionsFunctions): unknown {
	return context.getCurrentNodeParameter('accountId', { extractValue: true });
}

async function fetchList(
	context: ILoadOptionsFunctions,
	path: string,
	qs: IDataObject,
): Promise<ListResponse> {
	const credentials = await context.getCredentials('dialoraApi');
	const baseUrl = String(credentials.baseUrl).replace(/\/$/, '');

	return (await context.helpers.httpRequestWithAuthentication.call(context, 'dialoraApi', {
		method: 'GET',
		url: `${baseUrl}${path}`,
		qs,
		json: true,
	})) as ListResponse;
}

function phoneNumberLabel(row: IDataObject): string {
	const agentName = row.agent_name ? ` (${String(row.agent_name)})` : '';

	return `${String(row.phone_number)}${agentName}`;
}

export const listSearch = {
	async searchAccounts(
		this: ILoadOptionsFunctions,
		filter?: string,
		paginationToken?: string,
	): Promise<INodeListSearchResult> {
		const response = await fetchList(
			this,
			'/api/v1/accounts',
			buildListQuery({ filter, paginationToken, searchable: true }),
		);

		return toSearchResult(response, (row) => ({ name: String(row.name), value: String(row.id) }));
	},

	async searchAgents(
		this: ILoadOptionsFunctions,
		filter?: string,
		paginationToken?: string,
	): Promise<INodeListSearchResult> {
		const response = await fetchList(
			this,
			'/api/v1/agents',
			buildListQuery({
				filter,
				paginationToken,
				searchable: true,
				accountId: currentAccountId(this),
			}),
		);

		return toSearchResult(response, (row) => ({
			name: String(row.name ?? row.id),
			value: String(row.id),
		}));
	},

	async searchPhoneNumbers(
		this: ILoadOptionsFunctions,
		filter?: string,
		paginationToken?: string,
	): Promise<INodeListSearchResult> {
		const response = await fetchList(
			this,
			'/api/v1/phone-numbers',
			buildListQuery({ paginationToken, searchable: false, accountId: currentAccountId(this) }),
		);

		return toSearchResult(
			response,
			(row) => ({ name: phoneNumberLabel(row), value: String(row.phone_number) }),
			(row) => phoneNumberMatches(row, filter),
		);
	},

	async searchPhoneNumberIds(
		this: ILoadOptionsFunctions,
		filter?: string,
		paginationToken?: string,
	): Promise<INodeListSearchResult> {
		const response = await fetchList(
			this,
			'/api/v1/phone-numbers',
			buildListQuery({ paginationToken, searchable: false, accountId: currentAccountId(this) }),
		);

		return toSearchResult(
			response,
			(row) => ({ name: phoneNumberLabel(row), value: String(row.id) }),
			(row) => phoneNumberMatches(row, filter),
		);
	},

	async searchContactGroups(
		this: ILoadOptionsFunctions,
		filter?: string,
		paginationToken?: string,
	): Promise<INodeListSearchResult> {
		const response = await fetchList(
			this,
			'/api/v1/contact-groups',
			buildListQuery({
				filter,
				paginationToken,
				searchable: true,
				accountId: currentAccountId(this),
			}),
		);

		return toSearchResult(response, (row) => ({ name: String(row.name), value: String(row.id) }));
	},

	async searchCampaigns(
		this: ILoadOptionsFunctions,
		filter?: string,
		paginationToken?: string,
	): Promise<INodeListSearchResult> {
		const response = await fetchList(
			this,
			'/api/v1/campaigns',
			buildListQuery({
				filter,
				paginationToken,
				searchable: true,
				accountId: currentAccountId(this),
			}),
		);

		return toSearchResult(response, (row) => ({ name: String(row.title), value: String(row.id) }));
	},
};
