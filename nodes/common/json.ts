import {
	NodeOperationError,
	type IDataObject,
	type IExecuteSingleFunctions,
	type IHttpRequestOptions,
	type INode,
} from 'n8n-workflow';

/**
 * Read an n8n `json` parameter, which arrives as a string or (from an expression) as an object.
 * Empty input means "not set" and returns `undefined`, so an empty `{}` is never sent.
 */
export function parseJsonObject(
	node: INode,
	value: unknown,
	fieldName: string,
): IDataObject | undefined {
	if (value === undefined || value === null || value === '') {
		return undefined;
	}

	let parsed: unknown = value;

	if (typeof value === 'string') {
		try {
			parsed = JSON.parse(value);
		} catch {
			throw new NodeOperationError(node, `"${fieldName}" is not valid JSON`);
		}
	}

	if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
		throw new NodeOperationError(node, `"${fieldName}" must be a JSON object`);
	}

	return Object.keys(parsed).length === 0 ? undefined : (parsed as IDataObject);
}

/**
 * `preSend` for a JSON field. With `bodyProperty` the object is sent under that key; without it, its keys
 * are merged into the body and the node's own fields win on a clash.
 */
export function sendJsonField(parameterPath: string, fieldName: string, bodyProperty?: string) {
	return async function (
		this: IExecuteSingleFunctions,
		requestOptions: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const value = parseJsonObject(
			this.getNode(),
			this.getNodeParameter(parameterPath, ''),
			fieldName,
		);

		if (!value) {
			return requestOptions;
		}

		const body = (requestOptions.body ?? {}) as IDataObject;

		requestOptions.body = bodyProperty ? { ...body, [bodyProperty]: value } : { ...value, ...body };

		return requestOptions;
	};
}
