export type AiApiType = 'openai' | 'anthropic';

/**
 * 思考档位：off 为显式关闭思考；auto 为不传思考参数、由模型自行决定
 * （兼容不支持思考参数的模型）；其余由低到高。
 */
export type AiThinkingLevel = 'off' | 'minimal' | 'low' | 'medium' | 'high' | 'auto';
