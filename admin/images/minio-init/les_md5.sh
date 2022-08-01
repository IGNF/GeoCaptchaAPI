#! /bin/bash

rep='./png'
toponymes=( Combs-la-ville Lamballe Maubeuge Nancy Nantes )
index=( 01 02 03 04 )
context="context"

for toponyme in "${toponymes[@]}"
do
  hash=''
  for i in "${index[@]}"
  do
	  hash="${hash}$(md5sum ${rep}/${toponyme}-${i}.png | awk -F ' ' '{print $1}')"
  done

  hashContext=$(md5sum ${rep}/${toponyme}-${context}.png | awk -F ' ' '{print $1}')
  echo "${toponyme} => hash = ${hash} & hashContext = ${hashContext}"
done
