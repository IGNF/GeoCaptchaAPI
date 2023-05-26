#! /usr/bin/env bash

for i in {0..9}
do
  node test_mdb.js | grep "toponyme" 
done
