"use strict";

const process = require('process');
require('dotenv').config({ path: '../../dev/.env' });
const https = require('https');
const HttpsProxyAgent = require('https-proxy-agent');
const Stream = require('stream').Transform;
const fs = require('fs');


let GetHttps = class {
    
    constructor(hostname, path) {
        // TODO : vérifier l'URL ?
        this._url = `https://${hostname}${path}`;
    }
    
    getJSON(callback) {
        
        let proxy = process.env.HTTP_PROXY;
        let agent = new HttpsProxyAgent(proxy); 
         
        https.get(this._url, { agent: agent}, (res) => {
            
            console.log(this._url);
            
            const { statusCode } = res;
            const contentType = res.headers['content-type'];
    
            let error;
            // Any 2xx status code signals a successful response but
            // here we're only checking for 200.
            if (statusCode !== 200) {
                error = new Error('Request Failed.\n' +
                          `Status Code: ${statusCode}`);
            }
            else if (!/^application\/json/.test(contentType)) {
                error = new Error('Invalid content-type.\n' +
                          `Expected application/json but received ${contentType}`);
            }
            
            if (error) {
                console.error(error.message);
                // Consume response data to free up memory
                res.resume();
                callback(error, null);
            }
    
            res.setEncoding('utf8');
            let rawData = '';
            res.on('data', (chunk) => { rawData += chunk; });
            res.on('end', () => {
                try {
                    const parsedData = JSON.parse(rawData);
                    //console.log(parsedData);
                    callback(null, parsedData);
                } catch (e) {
                    console.error(e.message);
                    callback(e, null);
                }
            });
        }).on('error', (e) => {
            console.error(`Got error: ${e.message}`);
            callback(e, null);
        });
    }
    
    getImage(filename, callback) {
        
        let proxy = process.env.HTTP_PROXY;
        let agent = new HttpsProxyAgent(proxy); 
         
        https.get(this._url, { agent: agent}, (res) => {
            
            console.log(this._url);
            
            const { statusCode } = res;
            const contentType = res.headers['content-type'];
    
            let error;
            // Any 2xx status code signals a successful response but
            // here we're only checking for 200.
            if (statusCode !== 200) {
                error = new Error('Request Failed.\n' +
                          `Status Code: ${statusCode}`);
            }
            else if (!/^image\/png/.test(contentType)) {
                error = new Error('Invalid content-type.\n' +
                          `Expected application/json but received ${contentType}`);
            }
            
            if (error) {
                console.error(error.message);
                // Consume response data to free up memory
                res.resume();
                callback(error, null);
                
            }
            else {
                let uri_save_name   = `${process.env.BASE_PATH}${process.env.PNG}${filename}`;
                let uri_public_name = `file:///png/${filename}`;
                let data = new Stream();
                res.on('data', (chunk) => { data.push(chunk); });
                res.on('end',  ()      => { fs.writeFileSync(uri_save_name, data.read()); callback(null, uri_public_name); });
                
            }
        })
        .on('error', (e) => {
            console.error(`Got error: ${e.message}`);
            callback(e, null);
        });
    }
    
    getBuffer(id, callback) {
        
        let proxy = process.env.HTTP_PROXY;
        let agent = new HttpsProxyAgent(proxy); 
         
        https.get(this._url, { agent: agent}, (res) => {
            
            console.log(this._url);
            
            const { statusCode } = res;
            const contentType = res.headers['content-type'];
    
            let error;
            // Any 2xx status code signals a successful response but
            // here we're only checking for 200.
            if (statusCode !== 200) {
                error = new Error('Request Failed.\n' +
                          `Status Code: ${statusCode}`);
            }
            else if (!/^image\/png/.test(contentType)) {
                error = new Error('Invalid content-type.\n' +
                          `Expected application/json but received ${contentType}`);
            }
            
            if (error) {
                console.error(error.message);
                // Consume response data to free up memory
                res.resume();
                callback(error, null);
                
            }
            else {
                let body = '';
                
                res.on('data', function (chunk) {
                    body += chunk;
                });

                res.on('end', function() {
                    callback(null, { id : id, buffer: body});
                });
                
            }
        })
        .on('error', (e) => {
            console.error(`Got error: ${e.message}`);
            callback(e, null);
        });
    }
    
}


let PostHttps = class {
    
    constructor(hostname, path, postData) {
        // TODO : vérifier les paramètres

        this._postData = postData;

        this._options = {
            hostname: hostname,
            port: 443,
            method: 'https:',
            path: path,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': this._postData.length
            }
        };
    }
    
    post() {
        const req = https.request(this._options, (res) => {
            let data = '';
            console.log(`STATUS: ${res.statusCode}`);
            console.log(`HEADERS: ${JSON.stringify(res.headers)}`);
            res.setEncoding('utf8');
            res.on('data', (chunk) => {
                console.log(`BODY: ${chunk}`);
            });
            res.on('end', () => {
                console.log('No more data in response.');
            });
        });
        
        req.on('error', (e) => {
            console.error(`problem with request: ${e.message}`);
        });
        
        // Write data to request body
        req.write(this._postData);
        req.end();  
  }
  
/*    post() {
        const req = https.request(this._options, (res) => {
            let data = '';
        
            console.log('Status Code:', res.statusCode);
        
            res.on('data', (chunk) => {
                data += chunk;
            });
        
            res.on('end', () => {
                console.log('Body: ', JSON.parse(data));
            });
        
        })
        .on("error", (err) => {
            console.log("Error: ", err.message);
        });
        
        req.write(this._postData);
        req.end();
  }
*/
}


module.exports = {
  GetHttps  : GetHttps,
  PostHttps : PostHttps
};

/*

const postData = JSON.stringify({
  'msg': 'Hello World!'
});

const options = {
  hostname: 'wxs.ign.fr',
  port: 443,
  method: 'https:',
  path: '/cartes/geoportail/wmts?SERVICE=WMTS&REQUEST=GetCapabilities',
  method: 'GET',
};

const req = https.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  console.log(`HEADERS: ${JSON.stringify(res.headers)}`);
  res.setEncoding('utf8');
  res.on('data', (chunk) => {
    console.log(`BODY: ${chunk}`);
  });
  res.on('end', () => {
    console.log('No more data in response.');
  });
});

req.on('error', (e) => {
  console.error(`problem with request: ${e.message}`);
});

// Write data to request body
req.write(postData);
req.end();
*/
