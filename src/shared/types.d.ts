/**
 * 步骤数据结构 - 树形结构，可递归
 */
export interface Step {
    id: string;
    title: string;
    desc: string;
    involvedFiles: string[];
    children?: Step[];
}
/**
 * 解析记录
 */
export interface Record {
    id: string;
    createdAt: string;
    template: string;
    targetPath: string;
    steps: Step[];
}
/**
 * 历史记录项
 */
export interface HistoryItem {
    id: string;
    name: string;
    createdAt: string;
}
/**
 * 用户配置
 */
export interface UserConfig {
    apiKey?: string;
    model: string;
    baseUrl: string;
}
/**
 * Extension -> Webview 消息类型
 */
export type ExtensionMessage = {
    type: 'INIT';
    payload: {
        path: string;
        pathType: 'file' | 'folder';
    };
} | {
    type: 'LOAD_RECORD';
    payload: Record;
} | {
    type: 'AI_RESPONSE';
    payload: {
        stepId: string;
        result: string;
    };
} | {
    type: 'HISTORY_LIST';
    payload: HistoryItem[];
} | {
    type: 'ERROR';
    payload: {
        message: string;
    };
};
/**
 * Webview -> Extension 消息类型
 */
export type WebviewMessage = {
    type: 'PARSE';
    payload: {
        template: string;
        path: string;
    };
} | {
    type: 'LOAD_HISTORY';
    payload: {
        recordId: string;
    };
} | {
    type: 'EXECUTE_STEP';
    payload: ExecuteStepPayload;
} | {
    type: 'GET_HISTORY_LIST';
} | {
    type: 'OPEN_FILE';
    payload: string;
} | {
    type: 'SAVE_CONFIG';
    payload: UserConfig;
} | {
    type: 'GET_CONFIG';
};
/**
 * 执行步骤的 payload
 */
export interface ExecuteStepPayload {
    stepId: string;
    title: string;
    desc: string;
    involvedFiles: string[];
    userRequirement: string;
}
/**
 * 解析模板类型
 */
export type ParseTemplate = 'vue-router' | 'api-interface';
/**
 * 解析模板配置
 */
export interface TemplateConfig {
    id: ParseTemplate;
    name: string;
    description: string;
}
//# sourceMappingURL=types.d.ts.map