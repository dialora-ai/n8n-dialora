import type { INodeProperties } from 'n8n-workflow';
import { accountField } from '../../../../common/account';
import { idempotencyKeyField } from '../../../../common/idempotency';
import { sendJsonField } from '../../../../common/json';
import { contactGroupLocator } from '../../../../common/locators';
import { paginationFields } from '../../../../common/pagination';

const showForCreate = { operation: ['create', 'createMany'], resource: ['contact'] };
const showForById = { operation: ['update', 'delete'], resource: ['contact'] };
const showForGetAll = { operation: ['getAll'], resource: ['contact'] };

const CONTEXT_DESCRIPTION =
	'Custom fields the agent prompt can read as {field_name}. Names are lowercase letters, digits and underscores; values are text, numbers or true/false (at most 50 fields).';

export const contactCreateDescription: INodeProperties[] = [
	accountField(showForCreate, 'target'),
	{
		...contactGroupLocator(showForCreate, { description: 'Group the contacts are added to' }),
		routing: { send: { type: 'body', property: 'group_id', value: '={{ $parameter.groupId }}' } },
	},
	{
		displayName: 'First Name',
		name: 'firstName',
		type: 'string',
		required: true,
		default: '',
		displayOptions: { show: showForCreate },
		routing: { send: { type: 'body', property: 'first_name' } },
	},
	{
		displayName: 'Last Name',
		name: 'lastName',
		type: 'string',
		default: '',
		displayOptions: { show: showForCreate },
		routing: { send: { type: 'body', property: 'last_name' } },
	},
	{
		displayName: 'Phone',
		name: 'phone',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. +12125550123',
		displayOptions: { show: showForCreate },
		description: 'Phone number in E.164 format',
		routing: { send: { type: 'body', property: 'phone' } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showForCreate },
		options: [
			{
				displayName: 'Context (JSON)',
				name: 'context',
				type: 'json',
				default: '',
				placeholder: '{ "plan": "pro", "renewal_year": 2027 }',
				description: CONTEXT_DESCRIPTION,
				routing: {
					send: { preSend: [sendJsonField('additionalFields.context', 'Context', 'context')] },
				},
			},
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
				routing: { send: { type: 'body', property: 'email' } },
			},
		],
	},
	idempotencyKeyField({ operation: ['create'], resource: ['contact'] }),
];

export const contactByIdDescription: INodeProperties[] = [
	{
		displayName: 'Contact ID',
		name: 'contactId',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. cm9xab12c0001defg12345678',
		displayOptions: { show: showForById },
		description: 'ID of the contact, for example from Get Many',
	},
	accountField(showForById, 'resource'),
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: { operation: ['update'], resource: ['contact'] } },
		options: [
			{
				displayName: 'Context (JSON)',
				name: 'context',
				type: 'json',
				default: '',
				placeholder: '{ "plan": "enterprise", "old_field": null }',
				description:
					'Merged into the contact’s custom fields; a null value removes that field. Names are lowercase letters, digits and underscores.',
				routing: {
					send: { preSend: [sendJsonField('updateFields.context', 'Context', 'context')] },
				},
			},
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
				routing: { send: { type: 'body', property: 'email' } },
			},
			{
				displayName: 'First Name',
				name: 'first_name',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'first_name' } },
			},
			{
				displayName: 'Group ID',
				name: 'group_id',
				type: 'string',
				default: '',
				description: 'Move the contact to another group of the same account',
				routing: { send: { type: 'body', property: 'group_id' } },
			},
			{
				displayName: 'Last Name',
				name: 'last_name',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'last_name' } },
			},
			{
				displayName: 'Phone',
				name: 'phone',
				type: 'string',
				default: '',
				placeholder: 'e.g. +12125550123',
				description: 'Phone number in E.164 format',
				routing: { send: { type: 'body', property: 'phone' } },
			},
		],
	},
];

export const contactGetAllDescription: INodeProperties[] = [
	accountField(showForGetAll, 'filter'),
	...paginationFields(showForGetAll),
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add Filter',
		default: {},
		displayOptions: { show: showForGetAll },
		options: [
			{
				displayName: 'Email',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
				description: 'Only this email address, not case sensitive',
				routing: { send: { type: 'query', property: 'email' } },
			},
			{
				displayName: 'Group ID',
				name: 'group_id',
				type: 'string',
				default: '',
				description: 'Only contacts in this group',
				routing: { send: { type: 'query', property: 'group_id' } },
			},
			{
				displayName: 'Phone',
				name: 'phone',
				type: 'string',
				default: '',
				placeholder: 'e.g. +12125550123',
				description: 'Only this phone number, exactly (E.164)',
				routing: { send: { type: 'query', property: 'phone' } },
			},
			{
				displayName: 'Search',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Text to look for in the name, phone or email',
				routing: { send: { type: 'query', property: 'q' } },
			},
			{
				displayName: 'Source',
				name: 'source',
				type: 'string',
				default: '',
				placeholder: 'e.g. api',
				description: 'Only contacts that came from this source, exactly',
				routing: { send: { type: 'query', property: 'source' } },
			},
		],
	},
];
