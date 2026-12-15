import type { INodeProperties } from 'n8n-workflow';
import { accountField } from '../../../../common/account';
import { idempotencyKeyField } from '../../../../common/idempotency';
import { sendJsonField } from '../../../../common/json';
import { agentLocator, phoneNumberIdLocator } from '../../../../common/locators';
import { sendLanguages } from './languages';

const showForCreate = { operation: ['create'], resource: ['agent'] };
const showForById = { operation: ['update', 'publish'], resource: ['agent'] };
const showForUpdate = { operation: ['update'], resource: ['agent'] };
const showForPublish = { operation: ['publish'], resource: ['agent'] };

const LANGUAGES_DESCRIPTION =
	'Languages the agent speaks, separated by commas; the first is the main language. Example: en-US, es-ES.';

const ADDITIONAL_CONFIG_DESCRIPTION =
	'Any other agent setting, as in the Dialora API (for example llm, voice, transcriber, call_handling). The fields above win over the same keys here.';

const additionalConfigField = (parameterPath: string): INodeProperties => ({
	displayName: 'Additional Config (JSON)',
	name: 'additionalConfig',
	type: 'json',
	default: '',
	placeholder: '{ "voice": { "provider": "elevenlabs", "voice_id": "..." } }',
	description: ADDITIONAL_CONFIG_DESCRIPTION,
	routing: { send: { preSend: [sendJsonField(parameterPath, 'Additional Config')] } },
});

export const agentCreateDescription: INodeProperties[] = [
	accountField(showForCreate, 'target'),
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		default: '',
		placeholder: 'e.g. Front desk',
		displayOptions: { show: showForCreate },
		description: 'Agent name. Required unless you start from a template.',
		routing: { send: { type: 'body', property: 'name', value: '={{ $value || undefined }}' } },
	},
	{
		displayName: 'Prompt',
		name: 'prompt',
		type: 'string',
		typeOptions: { rows: 6 },
		default: '',
		displayOptions: { show: showForCreate },
		description: 'What the agent does and how it talks. Required unless you start from a template.',
		routing: { send: { type: 'body', property: 'prompt', value: '={{ $value || undefined }}' } },
	},
	{
		displayName: 'Languages',
		name: 'languages',
		type: 'string',
		default: '',
		placeholder: 'e.g. en-US',
		displayOptions: { show: showForCreate },
		description:
			'Languages the agent speaks, separated by commas; the first is the main language (for example en-US, es-ES). Required unless you start from a template.',
		routing: { send: { preSend: [sendLanguages('languages')] } },
	},
	{
		displayName: 'Direction',
		name: 'direction',
		type: 'options',
		default: 'inbound',
		displayOptions: { show: showForCreate },
		options: [
			{ name: 'Inbound', value: 'inbound', description: 'Answers calls' },
			{ name: 'Outbound', value: 'outbound', description: 'Places calls' },
		],
		description: 'Whether the agent answers or places calls. It cannot be changed later.',
		routing: { send: { type: 'body', property: 'direction' } },
	},
	{
		displayName: 'Publish',
		name: 'publish',
		type: 'boolean',
		default: true,
		displayOptions: { show: showForCreate },
		description:
			'Whether calls use everything you send from the start. Off: calls use a basic version until you publish.',
		routing: { send: { type: 'body', property: 'publish' } },
	},
	{
		...phoneNumberIdLocator(showForCreate, {
			required: false,
			description: 'Optional: a number of the account whose calls this agent should answer',
		}),
		routing: {
			send: {
				type: 'body',
				property: 'phone_number_id',
				value: '={{ $parameter.phoneNumberId || undefined }}',
			},
		},
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showForCreate },
		options: [
			additionalConfigField('additionalFields.additionalConfig'),
			{
				displayName: 'Template Fields (JSON)',
				name: 'templateFields',
				type: 'json',
				default: '',
				placeholder: '{ "business_name": "Bright Smiles Dental" }',
				description: 'With Template ID: values for the template’s fields, by field ID',
				routing: {
					send: {
						preSend: [
							sendJsonField(
								'additionalFields.templateFields',
								'Template Fields',
								'template_fields',
							),
						],
					},
				},
			},
			{
				displayName: 'Template ID',
				name: 'template_id',
				type: 'string',
				default: '',
				description:
					'Start from a Dialora agent template: its prompt, welcome message, languages and call handling',
				routing: { send: { type: 'body', property: 'template_id' } },
			},
			{
				displayName: 'Time Zone',
				name: 'timezone',
				type: 'string',
				default: '',
				placeholder: 'e.g. America/New_York',
				description: 'IANA time zone the agent uses for dates and times',
				routing: { send: { type: 'body', property: 'timezone' } },
			},
			{
				displayName: 'Welcome Message',
				name: 'welcome_message',
				type: 'string',
				default: '',
				description: 'First thing the agent says (up to 250 characters)',
				routing: { send: { type: 'body', property: 'welcome_message' } },
			},
		],
	},
	idempotencyKeyField(showForCreate),
];

export const agentByIdDescription: INodeProperties[] = [
	agentLocator(showForById),
	accountField(showForById, 'resource'),
	{
		displayName: 'Update Fields',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showForUpdate },
		description: 'Changes go to the draft; calls use them after Publish',
		options: [
			additionalConfigField('updateFields.additionalConfig'),
			{
				displayName: 'Languages',
				name: 'languages',
				type: 'string',
				default: '',
				placeholder: 'e.g. en-US, es-ES',
				description: LANGUAGES_DESCRIPTION,
				routing: { send: { preSend: [sendLanguages('updateFields.languages')] } },
			},
			{
				displayName: 'Name',
				name: 'name',
				type: 'string',
				default: '',
				routing: { send: { type: 'body', property: 'name' } },
			},
			{
				displayName: 'Prompt',
				name: 'prompt',
				type: 'string',
				typeOptions: { rows: 6 },
				default: '',
				routing: { send: { type: 'body', property: 'prompt' } },
			},
			{
				displayName: 'Time Zone',
				name: 'timezone',
				type: 'string',
				default: '',
				placeholder: 'e.g. America/New_York',
				routing: { send: { type: 'body', property: 'timezone' } },
			},
			{
				displayName: 'Welcome Message',
				name: 'welcome_message',
				type: 'string',
				default: '',
				description: 'First thing the agent says (up to 250 characters)',
				routing: { send: { type: 'body', property: 'welcome_message' } },
			},
		],
	},
	{
		displayName: 'Edit ID',
		name: 'editId',
		type: 'string',
		default: '',
		displayOptions: { show: { operation: ['update', 'publish'], resource: ['agent'] } },
		description:
			'Optional: the agent’s edit_id from an earlier read. The change is refused if someone saved the agent since.',
		routing: { request: { headers: { 'If-Match': '={{ $value || undefined }}' } } },
	},
	{
		displayName: 'Additional Fields',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Add Field',
		default: {},
		displayOptions: { show: showForPublish },
		options: [
			{
				displayName: 'Description',
				name: 'description',
				type: 'string',
				default: '',
				description: 'What changed in this version',
				routing: { send: { type: 'body', property: 'description' } },
			},
			{
				displayName: 'Label',
				name: 'label',
				type: 'string',
				default: '',
				placeholder: 'e.g. Faster greeting',
				description: 'Short name for this version',
				routing: { send: { type: 'body', property: 'label' } },
			},
		],
	},
];
