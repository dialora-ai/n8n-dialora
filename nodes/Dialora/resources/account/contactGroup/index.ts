import type { INodeProperties } from 'n8n-workflow';
import { accountField } from '../../../../common/account';
import { idempotencyKeyField } from '../../../../common/idempotency';
import { unwrapData } from '../../../../common/pagination';

const show = { operation: ['create'], resource: ['contactGroup'] };

export const contactGroupDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['contactGroup'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a contact group',
				description: 'Create a list to import contacts into, for example one per campaign',
				routing: {
					request: { method: 'POST', url: '/api/v1/contact-groups' },
					output: { postReceive: [unwrapData] },
				},
			},
		],
		default: 'create',
	},
	accountField(show, 'target'),
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. November leads',
		displayOptions: { show },
		description:
			'Group name, up to 100 characters; each group in an account needs a different name',
		routing: { send: { type: 'body', property: 'name' } },
	},
	idempotencyKeyField(show),
];
