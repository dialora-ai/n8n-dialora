import type { INodeProperties } from 'n8n-workflow';
import { unwrapData } from '../../../../common/pagination';
import {
	contactByIdDescription,
	contactCreateDescription,
	contactGetAllDescription,
} from './fields';

export const contactDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['contact'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a contact',
				description: 'Add one contact to a group',
				routing: {
					request: { method: 'POST', url: '/api/v1/contacts' },
					output: { postReceive: [unwrapData] },
				},
			},
			{
				name: 'Create Many',
				value: 'createMany',
				action: 'Create many contacts',
				description:
					'Add every input item as a contact in one go (up to 1000 per request); outputs one result per item',
			},
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete a contact',
				description: 'Delete a contact, for example when someone opts out',
				routing: {
					request: { method: 'DELETE', url: '=/api/v1/contacts/{{$parameter.contactId}}' },
					output: {
						postReceive: [
							{
								type: 'set',
								properties: { value: '={{ { "id": $parameter.contactId, "deleted": true } }}' },
							},
						],
					},
				},
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many contacts',
				description: 'Find contacts by phone, email, name, group or source',
				routing: {
					request: { method: 'GET', url: '/api/v1/contacts' },
					output: { postReceive: [unwrapData] },
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update a contact',
				description: 'Change a contact’s details or custom fields, or move it to another group',
				routing: {
					request: { method: 'PATCH', url: '=/api/v1/contacts/{{$parameter.contactId}}' },
					output: { postReceive: [unwrapData] },
				},
			},
		],
		default: 'create',
	},
	...contactCreateDescription,
	...contactByIdDescription,
	...contactGetAllDescription,
];
