import { getParameter, getEnvironmentVariable } from '@gatling.io/core';
import targetEnvResolver from './targetenvresolver.js';
import { Buffer } from 'buffer';

// Define the target environment (default: DEV)
// Reference: https://docs.gatling.io/guides/passing-parameters/#javascript
export const targetEnv = getEnvironmentVariable('targetEnv', 'DEV');

// scénario configuration
export const scenarioUsed = getEnvironmentVariable('scenario', 'scnAPILoad');

// Load testing configuration

// vu starting point
export const vu0 = parseInt(getEnvironmentVariable('vu0', '1'));
// vu target point
export const vu = parseInt(getEnvironmentVariable('vu', '1'));
// number of ramps for capacity test
export const nbRamps = parseInt(getEnvironmentVariable('nbRamps', '1'));

export const duration = parseInt(getEnvironmentVariable('durationMinutes', 1));
export const ramp_duration = parseInt(getEnvironmentVariable('rampDurationMinutes', 1));
export const testType = getEnvironmentVariable('testType', 'stress');

// Resolve environment-specific configurations
const targetObj = targetEnvResolver(targetEnv);
export const baseUrl = targetObj.baseUrl;
export const clientAppsFeederFile = targetObj.clientAppsFeederFile;

const infos = {
  angle: 0,
  h: '',
};
const stringJson = JSON.stringify(infos);
const stringBuffer = Buffer.from(stringJson);
export const challengeValue = stringBuffer.toString('base64');
