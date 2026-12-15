import type { IDisplayOptions, INodeProperties } from 'n8n-workflow';

interface LocatorOptions {
	displayName: string;
	name: string;
	searchListMethod: string;
	placeholder: string;
	description: string;
	required?: boolean;
}

function locator(show: IDisplayOptions['show'], options: LocatorOptions): INodeProperties {
	return {
		displayName: options.displayName,
		name: options.name,
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: options.required ?? true,
		displayOptions: { show },
		description: options.description,
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: { searchListMethod: options.searchListMethod, searchable: true },
			},
			{
				displayName: 'ID',
				name: 'id',
				type: 'string',
				placeholder: options.placeholder,
			},
		],
	};
}

export function agentLocator(
	show: IDisplayOptions['show'],
	overrides: Partial<LocatorOptions> = {},
): INodeProperties {
	return locator(show, {
		displayName: 'Agent',
		name: 'agentId',
		searchListMethod: 'searchAgents',
		placeholder: 'e.g. cm9x3c4d50001ijkl11223344',
		description: 'The agent',
		...overrides,
	});
}

/** From-number picker. Its value is the E.164 number itself, which is what the API takes. */
export function phoneNumberLocator(
	show: IDisplayOptions['show'],
	overrides: Partial<LocatorOptions> = {},
): INodeProperties {
	return locator(show, {
		displayName: 'From Number',
		name: 'fromNumber',
		searchListMethod: 'searchPhoneNumbers',
		placeholder: 'e.g. +12125550123',
		description: 'One of your active Dialora numbers to call from, in E.164 format',
		...overrides,
	});
}

/** Phone-number picker whose value is the number's ID (for routes that take `phone_number_id`). */
export function phoneNumberIdLocator(
	show: IDisplayOptions['show'],
	overrides: Partial<LocatorOptions> = {},
): INodeProperties {
	return locator(show, {
		displayName: 'Phone Number',
		name: 'phoneNumberId',
		searchListMethod: 'searchPhoneNumberIds',
		placeholder: 'e.g. cm9x5e6f70001mnop55667788',
		description: 'One of your Dialora phone numbers',
		...overrides,
	});
}

export function contactGroupLocator(
	show: IDisplayOptions['show'],
	overrides: Partial<LocatorOptions> = {},
): INodeProperties {
	return locator(show, {
		displayName: 'Contact Group',
		name: 'groupId',
		searchListMethod: 'searchContactGroups',
		placeholder: 'e.g. cm9x7g8h90001qrst99887766',
		description: 'The contact group',
		...overrides,
	});
}

export function campaignLocator(
	show: IDisplayOptions['show'],
	overrides: Partial<LocatorOptions> = {},
): INodeProperties {
	return locator(show, {
		displayName: 'Campaign',
		name: 'campaignId',
		searchListMethod: 'searchCampaigns',
		placeholder: 'e.g. cm9x9i0j10001uvwx11223344',
		description: 'The campaign',
		...overrides,
	});
}
