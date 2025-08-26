import * as vscode from 'vscode';
import * as path from 'path';
import { spawn, ChildProcess } from 'child_process';
import { WebviewManager } from './webviewManager';

let agentProcess: ChildProcess | null = null;

export function activate(context: vscode.ExtensionContext) {

    let disposable = vscode.commands.registerCommand('gemini-coding-agent-vscode.start', () => {
        const webviewManager = new WebviewManager(context);

        // --- Configuration ---
        // --- Configuration ---
        const apiKey = process.env.GOOGLE_API_KEY;
        if (!apiKey) {
            vscode.window.showErrorMessage('GOOGLE_API_KEY environment variable not set.');
            return;
        }
        const location = "us-central1";
        // --- End Configuration ---

        const agentDir = path.resolve(context.extensionPath, '../GeminiCodingAgent');
        const pythonPath = path.join(agentDir, '.venv', 'Scripts', 'python.exe');
        const agentArgs = [
            '-m', 
            'gemini_coding_agent.cli', 
            '--api-key', apiKey, 
            '--location', location
        ];
        // --- End Configuration ---

        const agentDir = path.resolve(context.extensionPath, '../GeminiCodingAgent');
        const pythonPath = path.join(agentDir, '.venv', 'Scripts', 'python.exe');
        const agentArgs = ['-m', 'gemini_coding_agent.cli', '--project-id', projectId, '--location', location];

        try {
            agentProcess = spawn(pythonPath, agentArgs, { cwd: agentDir });

            agentProcess.stdout?.on('data', (data) => {
                webviewManager.postMessage({ text: data.toString() });
            });

            agentProcess.stderr?.on('data', (data) => {
                webviewManager.postMessage({ text: `[ERROR] ${data.toString()}` });
            });

            webviewManager.onMessage(message => {
                if (message.command === 'userInput') {
                    agentProcess?.stdin?.write(message.text + '\n');
                }
            });

            agentProcess.on('close', (code) => {
                vscode.window.showInformationMessage(`Agent process exited with code ${code}`);
            });

        } catch (error: any) {
            vscode.window.showErrorMessage(`Failed to start agent: ${error.message}`);
        }
    });

    context.subscriptions.push(disposable);
}

export function deactivate() {
    if (agentProcess) {
        agentProcess.kill();
    }
}
