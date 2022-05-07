"use strict";

const fs = require('fs');
const https = require('https');
const HttpsProxyAgent = require('https-proxy-agent');
const Stream = require('stream').Transform;

const URL = "https://assets.digitalocean.com/how-to-process-images-in-node-js-with-sharp/sammy.png";
const filename = "local_sammy.png";


main().catch(err => console.log(err));


async function main() {
    
    let client = https;
    let proxy = "http://proxy.ign.fr:3128/";
    let agent = new HttpsProxyAgent(proxy);
    let cache = new CacheFS();
     
    client.request(URL, {agent: agent}, function(response) {                                        
        var data = new Stream();                                                    
        response.on('data', function(chunk) {                                       
            data.push(chunk);                                                         
        });
        
        response.on('end', function() {                                             
            fs.writeFileSync(filename, data.read());
        });                                                                         
    })
    .end();

    console.log("programme terminé");
    
    //process.exit(0);
    
}

