#! /bin/bash

# https://wmts.geopf.fr/wmts?layer=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&style=normal&tilematrixset=PM&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/png&TileMatrix=17&TileCol=66877&TileRow=47961

URL="https://wmts.geopf.fr/wmts"
TM=17
X=66876
Y=47960

LAYER="GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2"
PATH="style=normal&tilematrixset=PM&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/png"
for (( ROW=${Y}; ROW<=${Y}+2; ROW++ ))
do
  for (( COL=${X}; COL<=${X}+2; COL++ ))
  do
    echo "tile : ${LAYER} / [${COL},${ROW}]"
    echo "${LAYER}-${COL}-${ROW}.png"
    echo "${URL}?layer=${LAYER}&${PATH}&TileMatrix=${TM}&TileCol=${X}&TileRow=${Y}"
    `/usr/bin/curl -o "${LAYER}-${COL}-${ROW}.png" "${URL}?layer=${LAYER}&${PATH}&TileMatrix=${TM}&TileCol=${COL}&TileRow=${ROW}"` 
  done
done

LAYER="ORTHOIMAGERY.ORTHOPHOTOS"
PATH="style=normal&tilematrixset=PM&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg"
for (( ROW=${Y}; ROW<=${Y}+2; ROW++ ))
do
  for (( COL=${X}; COL<=${X}+2; COL++ ))
  do
    echo "tile : ${LAYER} / [${COL},${ROW}]"
    echo "${LAYER}-${COL}-${ROW}.png"
    echo "${URL}?layer=${LAYER}&${PATH}&TileMatrix=${TM}&TileCol=${X}&TileRow=${Y}"
    `/usr/bin/curl -o "${LAYER}-${COL}-${ROW}.png" "${URL}?layer=${LAYER}&${PATH}&TileMatrix=${TM}&TileCol=${COL}&TileRow=${ROW}"` 
  done
done

