import * as vscode from 'vscode';

export class WebviewManager {
    private panel: vscode.WebviewPanel;
    private context: vscode.ExtensionContext;
    private onDidReceiveMessage: vscode.EventEmitter<any> = new vscode.EventEmitter<any>();

    constructor(context: vscode.ExtensionContext) {
        this.context = context;
        this.panel = vscode.window.createWebviewPanel(
            'geminiAgentChat',
            'Gemini Agent',
            vscode.ViewColumn.Two,
            {
                enableScripts: true,
                localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, 'out')]
            }
        );

        this.panel.webview.html = this.getWebviewContent();

        this.panel.webview.onDidReceiveMessage(
            message => {
                this.onDidReceiveMessage.fire(message);
            },
            undefined,
            context.subscriptions
        );
    }

    public onMessage(callback: (message: any) => void): vscode.Disposable {
        return this.onDidReceiveMessage.event(callback);
    }

    public postMessage(message: any) {
        this.panel.webview.postMessage(message);
    }

    private getWebviewContent(): string {
        return `<!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>Gemini Agent</title>
                <style>
                    body {
                        font-family: var(--vscode-font-family);
                        color: var(--vscode-editor-foreground);
                        background-color: var(--vscode-editor-background);
                        display: flex;
                        flex-direction: column;
                        height: 100vh;
                        margin: 0;
                    }
                    #chat-container {
                        flex: 1;
                        overflow-y: auto;
                        padding: 10px;
                    }
                    .message {
                        margin-bottom: 10px;
                        padding: 8px 12px;
                        border-radius: 5px;
                    }
                    .user-message {
                        background-color: var(--vscode-list-activeSelectionBackground);
                        color: var(--vscode-list-activeSelectionForeground);
                        align-self: flex-end;
                    }
                    .agent-message {
                        background-color: var(--vscode-editorWidget-background);
                    }
                    #input-container {
                        display: flex;
                        padding: 10px;
                        border-top: 1px solid var(--vscode-editorWidget-border);
                    }
                    #user-input {
                        flex: 1;
                        background-color: var(--vscode-input-background);
                        color: var(--vscode-input-foreground);
                        border: 1px solid var(--vscode-input-border);
                        border-radius: 3px;
                        padding: 5px;
                    }
                    button {
                        margin-left: 10px;
                        background-color: var(--vscode-button-background);
                        color: var(--vscode-button-foreground);
                        border: none;
                        border-radius: 3px;
                        padding: 5px 10px;
                        cursor: pointer;
                    }
                    button:hover {
                        background-color: var(--vscode-button-hoverBackground);
                    }
                </style>
            </head>
            <body>
                <div id="chat-container"></div>
                <div id="input-container">
                    <input type="text" id="user-input" placeholder="Type your message...">
                    <button id="send-button">Send</button>
                </div>

                <script>
                    const vscode = acquireVsCodeApi();
                    const chatContainer = document.getElementById('chat-container');
                    const userInput = document.getElementById('user-input');
                    const sendButton = document.getElementById('send-button');

                    sendButton.addEventListener('click', sendMessage);
                    userInput.addEventListener('keydown', (event) => {
                        if (event.key === 'Enter') {
                            sendMessage();
                        }
                    });

                    function sendMessage() {
                        const message = userInput.value;
                        if (message.trim() === '') return;

                        const userMessageDiv = document.createElement('div');
                        userMessageDiv.className = 'message user-message';
                        userMessageDiv.textContent = 'You: ' + message;
                        chatContainer.appendChild(userMessageDiv);

                        vscode.postMessage({ command: 'userInput', text: message });

                        userInput.value = '';
                        chatContainer.scrollTop = chatContainer.scrollHeight;
                    }

                    window.addEventListener('message', event => {
                        const message = event.data;
                        const agentMessageDiv = document.createElement('div');
                        agentMessageDiv.className = 'message agent-message';
                        agentMessageDiv.textContent = 'Agent: ' + message.text;
                        chatContainer.appendChild(agentMessageDiv);
                        chatContainer.scrollTop = chatContainer.scrollHeight;
                    });
                </script>
            </body>
            </html>`;
    }
}
