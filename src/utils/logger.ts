import { inspector } from '../ui/ui-manager';
import { Module } from '../shared/modules';
import { LogLevel } from '../shared/log-types';

const PROJECT_TAG = '[live-bot]';


function appendLog(level: LogLevel, module: Module, message: string, args: unknown[]): void {
  inspector.append(level, module, `${message}`, args);
}

export const log = {
  trace: (module: Module, message: string, ...args: unknown[]): void => {
    console.log(`${PROJECT_TAG} ${message}`, ...args);
    appendLog(LogLevel.TRACE, module, message, args);
  },

  info: (module: Module, message: string, ...args: unknown[]): void => {
    console.log(`${PROJECT_TAG} ${message}`, ...args);
    appendLog(LogLevel.INFO, module, message, args);
  },

  warn: (module: Module, message: string, ...args: unknown[]): void => {
    console.warn(`${PROJECT_TAG} ${message}`, ...args);
    appendLog(LogLevel.WARN, module, message, args);
  },

  error: (module: Module, message: string, ...args: unknown[]): void => {
    console.error(`${PROJECT_TAG} ${message}`, ...args);
    appendLog(LogLevel.ERROR, module, message, args);
  },
};
