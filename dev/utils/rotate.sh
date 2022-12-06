#! /bin/bash

png_in="../images/minio-init/png/"
png_out="../images/minio-init/pngr/"

mkdir ${png_out}

for file in $(ls ${png_in}); do
  echo ${file%%.png}
  cp "${png_in}${file}" "${png_out}${file%%.png}-00.png"
  convert -rotate 90  "${png_in}${file}" "${png_out}${file%%.png}-01.png"
  convert -rotate 180 "${png_in}${file}" "${png_out}${file%%.png}-02.png"
  convert -rotate 270 "${png_in}${file}" "${png_out}${file%%.png}-03.png"
done
