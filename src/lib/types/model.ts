export type AiModel = {
    id: string;
    label: string;
    provider: string;
};

export type ModelSettings = {
    selectedModel: string;
    rememberModel: boolean;
    modelStorageError: boolean;
    onModelChange: (model: string, persist: boolean) => void;
};
