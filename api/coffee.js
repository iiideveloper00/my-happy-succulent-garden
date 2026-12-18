'use strict';
const {handler,createVerifier}=require('../lib/coffee-verifier.js');
const {googlePublisher}=require('../lib/play.js');
module.exports=handler(createVerifier(googlePublisher(process.env),require('@vercel/blob')));
